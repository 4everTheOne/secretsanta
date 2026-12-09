import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import {
  GeneratedPairs,
  getBlockedReceiverDiagnostics,
  getCandidateReceiverDiagnostics,
  generateGenerationHash,
  generatePairs,
  hasValidPairing,
  getParticipantsWithoutCandidateReceivers,
  getSharedSoleReceiverBottlenecks,
  isGroupPairAllowed,
} from './generatePairs';
import { GroupRestriction, Participant, Rule } from '../types';
import { parseParticipantsText, ParseSuccess } from './parseParticipants';

describe('generatePairs', () => {
  // Arbitrary to generate valid participant names (non-empty strings)
  const nameArb = fc.string({ minLength: 1 }).map(s => s.trim()).filter(s => s.length > 0);

  // Arbitrary to generate a valid participant
  const participantArb = fc.record({
    id: fc.string(),
    name: nameArb,
    rules: fc.array(
      fc.record({
        type: fc.constantFrom<'must' | 'mustNot'>('must', 'mustNot'),
        targetParticipantId: fc.integer({ min: 0 })
      }),
      { maxLength: 3 }
    )
  });

  // Updated participantsArb to generate valid rule combinations
  const participantsArb = fc.dictionary(
    fc.string(),
    participantArb,
    { minKeys: 2, maxKeys: 10 }
  ).map(participants => {
    // Fix rule IDs and ensure rule consistency
    return Object.fromEntries(
      Object.entries(participants).map(([id, participant]) => {
        const rules = participant.rules
          // Remove duplicate rules for the same target
          .filter((rule, index, self) => 
            index === self.findIndex(r => r.targetParticipantId === rule.targetParticipantId)
          )
          // Ensure valid IDs
          .map(r => ({
            ...r,
            targetParticipantId: Object.keys(participants)[
              r.targetParticipantId % Object.keys(participants).length
            ]
          }));

        // Ensure no more than one MUST rule
        const mustRules = rules.filter(r => r.type === 'must');
        const validRules = mustRules.length > 1 
          ? [mustRules[0], ...rules.filter(r => r.type === 'mustNot')]
          : rules;

        // Remove conflicting MUST/MUST NOT rules
        const mustRule = validRules.find(r => r.type === 'must');
        const finalRules = mustRule
          ? validRules.filter(r => 
              r.type === 'must' || 
              r.targetParticipantId !== mustRule.targetParticipantId
            )
          : validRules;

        return [id, {
          ...participant,
          id,
          rules: finalRules
        }];
      })
    );
  });

  it('blocks pairings when every group combination is restricted', () => {
    const participants: Record<string, Participant> = {
      Alex: { id: 'Alex', name: 'Alex', groupIds: ['day-24'], rules: [] },
      Sam: { id: 'Sam', name: 'Sam', groupIds: ['day-25'], rules: [] },
    };
    const restrictions: GroupRestriction[] = [
      { giverGroupId: 'day-24', receiverGroupId: 'day-25' },
      { giverGroupId: 'day-25', receiverGroupId: 'day-24' },
    ];

    expect(generatePairs(participants, restrictions)).toBeNull();
    expect(hasValidPairing(participants, restrictions)).toBe(false);
    expect(hasValidPairing(participants)).toBe(true);
  });

  it('detects when each giver has an option but no complete assignment exists', () => {
    const participants: Record<string, Participant> = {
      Alex: {
        id: 'Alex',
        name: 'Alex',
        rules: [{ type: 'must', targetParticipantId: 'Sam' }],
      },
      Sam: {
        id: 'Sam',
        name: 'Sam',
        rules: [{ type: 'must', targetParticipantId: 'Jordan' }],
      },
      Jordan: {
        id: 'Jordan',
        name: 'Jordan',
        rules: [{ type: 'must', targetParticipantId: 'Sam' }],
      },
    };

    expect(hasValidPairing(participants)).toBe(false);
    expect(getParticipantsWithoutCandidateReceivers(participants)).toEqual([]);
  });

  it('identifies participants with no eligible receivers', () => {
    const participants: Record<string, Participant> = {
      Alex: { id: 'Alex', name: 'Alex', groupIds: ['day-24'], rules: [] },
      Sam: { id: 'Sam', name: 'Sam', groupIds: ['day-25'], rules: [] },
    };
    const restrictions: GroupRestriction[] = [
      { giverGroupId: 'day-24', receiverGroupId: 'day-25' },
      { giverGroupId: 'day-25', receiverGroupId: 'day-24' },
    ];

    expect(getParticipantsWithoutCandidateReceivers(participants, restrictions)).toEqual([
      'Alex',
      'Sam',
    ]);
  });

  it('shows which receivers remain available for each participant', () => {
    const participants: Record<string, Participant> = {
      Alex: { id: 'Alex', name: 'Alex', groupIds: ['day-24'], rules: [] },
      Sam: { id: 'Sam', name: 'Sam', groupIds: ['day-25'], rules: [] },
      Jordan: { id: 'Jordan', name: 'Jordan', rules: [] },
    };
    const restrictions: GroupRestriction[] = [
      { giverGroupId: 'day-24', receiverGroupId: 'day-25' },
    ];

    expect(getCandidateReceiverDiagnostics(participants, restrictions)).toEqual([
      { giverId: 'Alex', receiverIds: ['Jordan'] },
      { giverId: 'Sam', receiverIds: ['Alex', 'Jordan'] },
      { giverId: 'Jordan', receiverIds: ['Alex', 'Sam'] },
    ]);
  });

  it('explains blocked receiver options by group and individual rules', () => {
    const participants: Record<string, Participant> = {
      Alex: {
        id: 'Alex',
        name: 'Alex',
        groupIds: ['day-24'],
        rules: [{ type: 'mustNot', targetParticipantId: 'Sam' }],
      },
      Sam: {
        id: 'Sam',
        name: 'Sam',
        groupIds: ['day-25'],
        rules: [{ type: 'must', targetParticipantId: 'Jordan' }],
      },
      Jordan: { id: 'Jordan', name: 'Jordan', groupIds: ['day-25'], rules: [] },
    };
    const restrictions: GroupRestriction[] = [
      { giverGroupId: 'day-24', receiverGroupId: 'day-25' },
    ];

    const diagnostics = getBlockedReceiverDiagnostics(participants, restrictions);

    expect(diagnostics.find(({ giverId }) => giverId === 'Alex')).toEqual({
      giverId: 'Alex',
      blockedReceivers: [
        {
          receiverId: 'Sam',
          reasons: [
            {
              type: 'group',
              blockedPairs: [{ giverGroupId: 'day-24', receiverGroupId: 'day-25' }],
            },
            { type: 'mustNot' },
          ],
        },
        {
          receiverId: 'Jordan',
          reasons: [
            {
              type: 'group',
              blockedPairs: [{ giverGroupId: 'day-24', receiverGroupId: 'day-25' }],
            },
          ],
        },
      ],
    });
    expect(diagnostics.find(({ giverId }) => giverId === 'Sam')).toEqual({
      giverId: 'Sam',
      blockedReceivers: [
        {
          receiverId: 'Alex',
          reasons: [{ type: 'must', requiredReceiverIds: ['Jordan'] }],
        },
      ],
    });
  });

  it('finds recipients who are the sole option for multiple givers', () => {
    expect(getSharedSoleReceiverBottlenecks([
      { giverId: 'Alex', receiverIds: ['Jordan'] },
      { giverId: 'Sam', receiverIds: ['Jordan'] },
      { giverId: 'Jordan', receiverIds: ['Alex', 'Sam'] },
    ])).toEqual([
      { receiverId: 'Jordan', giverIds: ['Alex', 'Sam'] },
    ]);
  });

  it('allows a pairing when at least one group combination is permitted', () => {
    const giver: Participant = {
      id: 'Alex',
      name: 'Alex',
      groupIds: ['day-24', 'day-25'],
      rules: [],
    };
    const receiver: Participant = {
      id: 'Sam',
      name: 'Sam',
      groupIds: ['day-24'],
      rules: [],
    };
    const restrictions: GroupRestriction[] = [
      { giverGroupId: 'day-24', receiverGroupId: 'day-25' },
      { giverGroupId: 'day-25', receiverGroupId: 'day-24' },
    ];

    expect(isGroupPairAllowed(giver, receiver, restrictions)).toBe(true);
    expect(isGroupPairAllowed(receiver, giver, restrictions)).toBe(true);
    expect(generatePairs({ [giver.id]: giver, [receiver.id]: receiver }, restrictions)).not.toBeNull();
  });

  it('applies group restrictions directionally and leaves ungrouped participants unrestricted', () => {
    const day24: Participant = {
      id: 'day24',
      name: 'Day 24',
      groupIds: ['day-24'],
      rules: [],
    };
    const day25: Participant = {
      id: 'day25',
      name: 'Day 25',
      groupIds: ['day-25'],
      rules: [],
    };
    const ungrouped: Participant = { id: 'ungrouped', name: 'Ungrouped', rules: [] };
    const restrictions: GroupRestriction[] = [
      { giverGroupId: 'day-24', receiverGroupId: 'day-25' },
    ];

    expect(isGroupPairAllowed(day24, day25, restrictions)).toBe(false);
    expect(isGroupPairAllowed(day25, day24, restrictions)).toBe(true);
    expect(isGroupPairAllowed(day24, ungrouped, restrictions)).toBe(true);
    expect(isGroupPairAllowed(ungrouped, day25, restrictions)).toBe(true);
  });

  it('does not generate a pairing blocked by a directional group restriction', () => {
    const participants: Record<string, Participant> = {
      day24: { id: 'day24', name: 'Day 24', groupIds: ['day-24'], rules: [] },
      day25: { id: 'day25', name: 'Day 25', groupIds: ['day-25'], rules: [] },
      ungrouped: { id: 'ungrouped', name: 'Ungrouped', rules: [] },
    };
    const result = generatePairs(participants, [
      { giverGroupId: 'day-24', receiverGroupId: 'day-25' },
    ]);

    expect(result).not.toBeNull();
    expect(result?.pairings).not.toContainEqual({
      giver: { id: 'day24', name: 'Day 24' },
      receiver: { id: 'day25', name: 'Day 25' },
    });
  });

  it('includes participant identity, group membership, and restrictions in the generated-pair hash', () => {
    const participants: Record<string, Participant> = {
      Alex: { id: 'Alex', name: 'Alex', rules: [] },
      Sam: { id: 'Sam', name: 'Sam', rules: [] },
    };
    const originalHash = generateGenerationHash(participants);
    const replacements: Record<string, Participant> = {
      Jordan: { id: 'Jordan', name: 'Jordan', rules: [] },
      Taylor: { id: 'Taylor', name: 'Taylor', rules: [] },
    };
    const renamedParticipants = {
      ...participants,
      Alex: { ...participants.Alex, name: 'Alicia' },
    };
    participants.Alex.groupIds = ['day-24'];

    expect(generateGenerationHash(replacements)).not.toBe(originalHash);
    expect(generateGenerationHash(renamedParticipants)).not.toBe(originalHash);
    expect(generateGenerationHash(participants)).not.toBe(originalHash);
    expect(generateGenerationHash(participants, [
      { giverGroupId: 'day-24', receiverGroupId: 'day-25' },
    ])).not.toBe(generateGenerationHash(participants));
  });

  it('rejects a Must rule that targets the giver themself', () => {
    const participants: Record<string, Participant> = {
      Alex: {
        id: 'Alex',
        name: 'Alex',
        rules: [{ type: 'must', targetParticipantId: 'Alex' }],
      },
      Sam: { id: 'Sam', name: 'Sam', rules: [] },
      Jordan: { id: 'Jordan', name: 'Jordan', rules: [] },
    };

    expect(generatePairs(participants)).toBeNull();
  });

  it('should always return valid pairings or null', () => {
    fc.assert(
      fc.property(participantsArb, (participants) => {
        const result = generatePairs(participants);
        
        if (result === null) {
          return true; // Null is a valid result
        }

        // Properties that must hold for valid pairings:
        expect(result.pairings).toHaveLength(Object.keys(participants).length);
        
        const givers = new Set(result.pairings.map(({giver}) => giver.id));
        const receivers = new Set(result.pairings.map(({receiver}) => receiver.id));
        
        // Everyone gives exactly once
        expect(givers.size).toBe(Object.keys(participants).length);
        // Everyone receives exactly once
        expect(receivers.size).toBe(Object.keys(participants).length);
        
        // All MUST rules are respected
        result.pairings.forEach(({giver, receiver}) => {
          const mustRules = participants[giver.id].rules.filter(r => r.type === 'must');
          
          mustRules.forEach(rule => {
            expect(receiver.id).toBe(rule.targetParticipantId);
          });
        });

        // All MUST NOT rules are respected
        result.pairings.forEach(({giver, receiver}) => {
          const mustNotRules = participants[giver.id].rules.filter(r => r.type === 'mustNot');
          
          mustNotRules.forEach(rule => {
            expect(receiver.id).not.toBe(rule.targetParticipantId);
          });
        });

        // No self-assignments
        result.pairings.forEach(({giver, receiver}) => {
          expect(giver.id).not.toBe(receiver.id);
        });
      })
    );
  });

  it('should return null for impossible configurations', () => {
    // Test case: everyone MUST NOT give to everyone else
    fc.assert(
      fc.property(fc.integer({ min: 2, max: 5 }), (size) => {
        const participants: Record<string, Participant> = {};
        for (let i = 0; i < size; i++) {
          const id = `person${i}`;
          participants[id] = {
            id,
            name: `Person${i}`,
            rules: Object.keys(participants).map(targetId => ({
              type: 'mustNot' as const,
              targetParticipantId: targetId
            }))
          };
        }

        const result = generatePairs(participants);
        expect(result).toBeNull();
      })
    );
  });

  it('should handle circular MUST rules correctly', () => {
    const participants: Record<string, Participant> = {
      'A': { id: 'A', name: 'A', rules: [{ type: 'must', targetParticipantId: 'B' }] },
      'B': { id: 'B', name: 'B', rules: [{ type: 'must', targetParticipantId: 'C' }] },
      'C': { id: 'C', name: 'C', rules: [{ type: 'must', targetParticipantId: 'A' }] },
    };

    const result = generatePairs(participants);
    expect(result?.pairings.map(({giver, receiver}) => [
      participants[giver.id],
      participants[receiver.id],
    ])).toEqual([
      [participants['A'], participants['B']],
      [participants['B'], participants['C']],
      [participants['C'], participants['A']],
    ]);
  });

  it('should return null for invalid rule configurations', () => {
    // Test multiple MUST rules
    const multiMustParticipants: Record<string, Participant> = {
      'A': { 
        id: 'A',
        name: 'A', 
        rules: [
          { type: 'must', targetParticipantId: 'B' },
          { type: 'must', targetParticipantId: 'C' }
        ] 
      },
      'B': { id: 'B', name: 'B', rules: [] },
      'C': { id: 'C', name: 'C', rules: [] },
    };

    expect(generatePairs(multiMustParticipants)).toBeNull();

    // Test conflicting MUST/MUST NOT rules
    const conflictingRulesParticipants: Record<string, Participant> = {
      'A': { 
        id: 'A',
        name: 'A', 
        rules: [
          { type: 'must', targetParticipantId: 'B' },
          { type: 'mustNot', targetParticipantId: 'B' }
        ] 
      },
      'B': { id: 'B', name: 'B', rules: [] },
    };

    expect(generatePairs(conflictingRulesParticipants)).toBeNull();
  });

  it('should support generating complex configurations', () => {
    const parseResult = parseParticipantsText(`
      Alice !Brian !Claire
      Brian !Alice !Claire
      Claire !Brian !Alice
      Ethan !Fiona !Grace !Hannah !Ivy !Jack !Kyle
      Fiona !Ethan !Grace !Hannah !Ivy !Jack !Kyle
      Grace !Fiona !Ethan !Hannah !Ivy !Jack !Kyle
      Hannah !Fiona !Grace !Ethan !Ivy !Jack !Kyle
      Ivy !Fiona !Grace !Hannah !Ethan !Jack !Kyle
      Kyle !Fiona !Grace !Hannah !Ethan !Jack !Ivy
      Logan !Sophie
      Sophie !Logan
      Matthew !Nina !Olivia !Paige !Quinn !Ryan
      Nina !Matthew !Olivia !Paige !Quinn !Ryan
      Olivia !Nina !Matthew !Paige !Quinn !Ryan
      Paige !Nina !Olivia !Matthew !Quinn !Ryan
      Jack !Fiona !Grace !Hannah !Ethan !Ivy !Kyle
      Quinn !Matthew !Nina !Olivia !Paige !Ryan
      Ryan !Quinn !Matthew !Nina !Olivia !Paige
    `);

    expect(parseResult.ok).toBe(true);
    const parseOk = parseResult as ParseSuccess;

    const result = generatePairs(parseOk.participants);
    expect(result).not.toBeNull();
  });

  it('should generate valid pairings for a given complex configuration', () => {
    const parseResult = parseParticipantsText(`
      Alice !Brian !Claire
      Brian !Alice !Claire
      Claire !Brian !Alice
      Ethan !Fiona !Grace !Hannah !Ivy !Jack !Kyle
      Fiona !Ethan !Grace !Hannah !Ivy !Jack !Kyle
      Grace !Fiona !Ethan !Hannah !Ivy !Jack !Kyle
      Hannah !Fiona !Grace !Ethan !Ivy !Jack !Kyle
      Ivy !Fiona !Grace !Hannah !Ethan !Jack !Kyle
      Kyle !Fiona !Grace !Hannah !Ethan !Jack !Ivy
      Logan !Sophie
      Sophie !Logan
      Matthew !Nina !Olivia !Paige !Quinn !Ryan
      Nina !Matthew !Olivia !Paige !Quinn !Ryan
      Olivia !Nina !Matthew !Paige !Quinn !Ryan
      Paige !Nina !Olivia !Matthew !Quinn !Ryan
      Jack !Fiona !Grace !Hannah !Ethan !Ivy !Kyle
      Quinn !Matthew !Nina !Olivia !Paige !Ryan
      Ryan !Quinn !Matthew !Nina !Olivia !Paige
    `);

    expect(parseResult.ok).toBe(true);
    const parseOk = parseResult as ParseSuccess;

    for (let t = 0; t < 100; t++) {
      const generationResult = generatePairs(parseOk.participants);

      expect(generationResult).not.toBeNull();
      const {pairings} = generationResult as GeneratedPairs;

      // Verify each participant gives and receives exactly once
      const givers = new Set(pairings.map(p => p.giver.id));
      const receivers = new Set(pairings.map(p => p.receiver.id));
      expect(givers.size).toBe(Object.keys(parseOk.participants).length);
      expect(receivers.size).toBe(Object.keys(parseOk.participants).length);

      // Verify no self-assignments
      for (const {giver, receiver} of pairings) {
        expect(giver.id).not.toBe(receiver.id);
      }

      // Verify all MUST NOT rules are respected
      for (const {giver, receiver} of pairings) {
        const participant = parseOk.participants[giver.id];
        const mustNotRules = participant.rules.filter(r => r.type === 'mustNot');
        
        for (const rule of mustNotRules) {
          expect(receiver.id).not.toBe(rule.targetParticipantId);
        }
      }

      // Verify all MUST rules are respected
      for (const {giver, receiver} of pairings) {
        const participant = parseOk.participants[giver.id];
        const mustRules = participant.rules.filter(r => r.type === 'must');

        for (const rule of mustRules) {
          expect(receiver.id).toBe(rule.targetParticipantId);
        }
      }
    }
  });
}); 
