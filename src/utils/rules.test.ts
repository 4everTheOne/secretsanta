import { describe, expect, it } from 'vitest';
import type { Participant, Rule } from '../types';
import { addRuleToList, getParticipantRuleSummary, setRuleForTarget } from './rules';

describe('addRuleToList', () => {
  it('adds a Must rule and limits the list to one Must rule', () => {
    const rules: Rule[] = [];
    const added = addRuleToList(rules, 'must', 'sam');

    expect(added).toEqual({
      rules: [{ type: 'must', targetParticipantId: 'sam' }],
      feedback: null,
      added: true,
    });

    const secondMust = addRuleToList(added.rules, 'must', 'alex');
    expect(secondMust.rules).toBe(added.rules);
    expect(secondMust.feedback).toBe('rules.onlyOneMustRule');
    expect(secondMust.added).toBe(false);
  });

  it('reports the existing Must/Must Not conflict and allows multiple distinct Must Not rules', () => {
    const mustNotRules: Rule[] = [{ type: 'mustNot', targetParticipantId: 'sam' }];
    const conflictingMust = addRuleToList(mustNotRules, 'must', 'alex');
    expect(conflictingMust.feedback).toBe('rules.removeOtherRuleTypeFirst');
    expect(conflictingMust.rules).toBe(mustNotRules);

    const mustRules: Rule[] = [{ type: 'must', targetParticipantId: 'sam' }];
    const conflictingMustNot = addRuleToList(mustRules, 'mustNot', 'alex');
    expect(conflictingMustNot.feedback).toBe('rules.removeOtherRuleTypeFirst');
    expect(conflictingMustNot.rules).toBe(mustRules);

    const firstMustNot = addRuleToList([], 'mustNot', 'sam');
    const secondMustNot = addRuleToList(firstMustNot.rules, 'mustNot', 'alex');
    expect(secondMustNot).toEqual({
      rules: [
        { type: 'mustNot', targetParticipantId: 'sam' },
        { type: 'mustNot', targetParticipantId: 'alex' },
      ],
      feedback: null,
      added: true,
    });
  });

  it('ignores empty targets and duplicate Must Not targets', () => {
    const rules: Rule[] = [{ type: 'mustNot', targetParticipantId: 'sam' }];
    expect(addRuleToList(rules, 'mustNot', '')).toEqual({
      rules,
      feedback: null,
      added: false,
    });
    expect(addRuleToList(rules, 'mustNot', 'sam')).toEqual({
      rules,
      feedback: null,
      added: false,
    });
  });
});

describe('setRuleForTarget', () => {
  it('sets a rule for a target and can clear it without affecting other targets', () => {
    const rules: Rule[] = [
      { type: 'mustNot', targetParticipantId: 'bob' },
      { type: 'mustNot', targetParticipantId: 'charlie' },
    ];

    const updated = setRuleForTarget(rules, 'bob', 'mustNot');
    expect(updated).toEqual({
      rules: [
        { type: 'mustNot', targetParticipantId: 'charlie' },
        { type: 'mustNot', targetParticipantId: 'bob' },
      ],
      feedback: null,
      changed: true,
    });

    expect(setRuleForTarget(updated.rules, 'bob', 'none')).toEqual({
      rules: [{ type: 'mustNot', targetParticipantId: 'charlie' }],
      feedback: null,
      changed: true,
    });
  });

  it('keeps the existing rules when the selected direction would conflict', () => {
    const rules: Rule[] = [{ type: 'must', targetParticipantId: 'charlie' }];

    expect(setRuleForTarget(rules, 'bob', 'must')).toEqual({
      rules,
      feedback: 'rules.onlyOneMustRule',
      changed: false,
    });
    expect(setRuleForTarget(rules, 'bob', 'mustNot')).toEqual({
      rules,
      feedback: 'rules.removeOtherRuleTypeFirst',
      changed: false,
    });
  });

  it('does not change rules when clearing an unset direction', () => {
    const rules: Rule[] = [{ type: 'mustNot', targetParticipantId: 'charlie' }];

    expect(setRuleForTarget(rules, 'bob', 'none')).toEqual({
      rules,
      feedback: null,
      changed: false,
    });
  });
});

describe('getParticipantRuleSummary', () => {
  it('summarizes the Must target and all Must Not targets by participant name', () => {
    const participants: Record<string, Participant> = {
      alice: {
        id: 'alice',
        name: 'Alice',
        rules: [
          { type: 'must', targetParticipantId: 'bob' },
          { type: 'mustNot', targetParticipantId: 'charlie' },
          { type: 'mustNot', targetParticipantId: 'dana' },
        ],
      },
      bob: { id: 'bob', name: 'Bob', rules: [] },
      charlie: { id: 'charlie', name: 'Charlie', rules: [] },
      dana: { id: 'dana', name: 'Dana', rules: [] },
    };

    expect(getParticipantRuleSummary(participants, 'alice')).toEqual({
      mustGiveTo: { participantId: 'bob', name: 'Bob' },
      mustNotGiveTo: [
        { participantId: 'charlie', name: 'Charlie' },
        { participantId: 'dana', name: 'Dana' },
      ],
    });
  });

  it('reports an empty summary when the participant has no individual rules', () => {
    const participants: Record<string, Participant> = {
      alice: { id: 'alice', name: 'Alice', rules: [] },
    };

    expect(getParticipantRuleSummary(participants, 'alice')).toEqual({
      mustGiveTo: null,
      mustNotGiveTo: [],
    });
  });
});
