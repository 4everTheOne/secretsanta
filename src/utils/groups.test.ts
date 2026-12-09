import { describe, expect, it } from 'vitest';
import { GroupRestriction, Participant, ParticipantGroup } from '../types';
import {
  getGroupPairingCombinationCounts,
  removeGroupFromConfiguration,
  setGroupPairAllowed,
  setParticipantGroupMembership,
  validateGroupName,
} from './groups';

describe('getGroupPairingCombinationCounts', () => {
  it('counts unique blocked directions in the matrix and all possible combinations', () => {
    const groups: ParticipantGroup[] = [
      { id: 'day-24', name: '24' },
      { id: 'day-25', name: '25' },
      { id: 'day-26', name: '26' },
    ];
    const restrictions: GroupRestriction[] = [
      { giverGroupId: 'day-24', receiverGroupId: 'day-25' },
      { giverGroupId: 'day-25', receiverGroupId: 'day-24' },
      { giverGroupId: 'day-24', receiverGroupId: 'day-25' },
      { giverGroupId: 'removed-group', receiverGroupId: 'day-24' },
    ];

    expect(getGroupPairingCombinationCounts(groups, restrictions)).toEqual({
      blocked: 2,
      total: 9,
    });
  });
});

describe('validateGroupName', () => {
  const groups: ParticipantGroup[] = [{ id: 'group-1', name: 'Team' }];

  it('requires a non-blank name and rejects case-only duplicates', () => {
    expect(validateGroupName('   ', groups)).toBe('groups.nameRequired');
    expect(validateGroupName(' team ', groups)).toBe('groups.nameExists');
    expect(validateGroupName('Another team', groups)).toBeNull();
  });
});

describe('setGroupPairAllowed', () => {
  it('adds and removes only the requested direction', () => {
    const restrictions: GroupRestriction[] = [
      { giverGroupId: 'day-24', receiverGroupId: 'day-25' },
    ];

    const bothDirectionsBlocked = setGroupPairAllowed(
      restrictions,
      'day-25',
      'day-24',
      false
    );
    expect(bothDirectionsBlocked).toEqual([
      ...restrictions,
      { giverGroupId: 'day-25', receiverGroupId: 'day-24' },
    ]);

    expect(setGroupPairAllowed(
      bothDirectionsBlocked,
      'day-24',
      'day-25',
      true
    )).toEqual([
      { giverGroupId: 'day-25', receiverGroupId: 'day-24' },
    ]);
  });

  it('does not add duplicate restrictions when the requested state is unchanged', () => {
    const restrictions: GroupRestriction[] = [
      { giverGroupId: 'day-24', receiverGroupId: 'day-25' },
    ];

    expect(setGroupPairAllowed(
      restrictions,
      'day-24',
      'day-25',
      false
    )).toBe(restrictions);
  });
});

describe('setParticipantGroupMembership', () => {
  const participants: Record<string, Participant> = {
    alex: { id: 'alex', name: 'Alex', groupIds: ['day-24'], rules: [] },
  };

  it('adds and removes memberships without mutating the source participants', () => {
    const withBothGroups = setParticipantGroupMembership(participants, 'alex', 'day-25', true);
    expect(withBothGroups.alex.groupIds).toEqual(['day-24', 'day-25']);
    expect(participants.alex.groupIds).toEqual(['day-24']);

    const withoutGroups = setParticipantGroupMembership(withBothGroups, 'alex', 'day-24', false);
    expect(withoutGroups.alex.groupIds).toEqual(['day-25']);
    const withNoGroups = setParticipantGroupMembership(withoutGroups, 'alex', 'day-25', false);
    expect(withNoGroups.alex.groupIds).toBeUndefined();
  });

  it('leaves participants unchanged when membership is already selected or the participant is missing', () => {
    expect(setParticipantGroupMembership(participants, 'alex', 'day-24', true)).toBe(participants);
    expect(setParticipantGroupMembership(participants, 'missing', 'day-25', true)).toBe(participants);
  });
});

describe('removeGroupFromConfiguration', () => {
  it('removes all group references while preserving unrelated participant data', () => {
    const groups: ParticipantGroup[] = [
      { id: 'day-24', name: '24' },
      { id: 'day-25', name: '25' },
    ];
    const restrictions: GroupRestriction[] = [
      { giverGroupId: 'day-24', receiverGroupId: 'day-25' },
      { giverGroupId: 'day-25', receiverGroupId: 'day-24' },
      { giverGroupId: 'day-25', receiverGroupId: 'day-25' },
    ];
    const participants: Record<string, Participant> = {
      alex: {
        id: 'alex',
        name: 'Alex',
        hint: 'Board games',
        groupIds: ['day-24', 'day-25'],
        rules: [],
      },
      sam: { id: 'sam', name: 'Sam', groupIds: ['day-24'], rules: [] },
    };

    const result = removeGroupFromConfiguration('day-24', groups, restrictions, participants);

    expect(result.groups).toEqual([{ id: 'day-25', name: '25' }]);
    expect(result.restrictions).toEqual([
      { giverGroupId: 'day-25', receiverGroupId: 'day-25' },
    ]);
    expect(result.participants.alex).toEqual({
      id: 'alex',
      name: 'Alex',
      hint: 'Board games',
      groupIds: ['day-25'],
      rules: [],
    });
    expect(result.participants.sam).not.toHaveProperty('groupIds');
    expect(participants.alex.groupIds).toEqual(['day-24', 'day-25']);
    expect(participants.sam.groupIds).toEqual(['day-24']);
  });
});
