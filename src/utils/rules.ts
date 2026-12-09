import { Rule } from '../types';

export type RuleAddFeedback =
  | 'rules.onlyOneMustRule'
  | 'rules.removeOtherRuleTypeFirst';

export interface RuleAddResult {
  rules: Rule[];
  feedback: RuleAddFeedback | null;
  added: boolean;
}

export function addRuleToList(
  rules: Rule[],
  type: Rule['type'],
  targetParticipantId: string
): RuleAddResult {
  const hasMustRule = rules.some(rule => rule.type === 'must');
  const hasMustNotRule = rules.some(rule => rule.type === 'mustNot');

  if (type === 'must' && hasMustRule) {
    return { rules, feedback: 'rules.onlyOneMustRule', added: false };
  }

  if ((type === 'must' && hasMustNotRule) || (type === 'mustNot' && hasMustRule)) {
    return { rules, feedback: 'rules.removeOtherRuleTypeFirst', added: false };
  }

  if (!targetParticipantId || rules.some(rule =>
    rule.type === type &&
    (type === 'must' || rule.targetParticipantId === targetParticipantId)
  )) {
    return { rules, feedback: null, added: false };
  }

  return {
    rules: [...rules, { type, targetParticipantId }],
    feedback: null,
    added: true,
  };
}
