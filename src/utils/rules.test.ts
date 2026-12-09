import { describe, expect, it } from 'vitest';
import { Rule } from '../types';
import { addRuleToList } from './rules';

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
