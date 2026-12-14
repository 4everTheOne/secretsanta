import type { Participant, Rule } from '../types';

export type RuleAddFeedback =
  | 'rules.onlyOneMustRule'
  | 'rules.removeOtherRuleTypeFirst';

export interface RuleAddResult {
  rules: Rule[];
  feedback: RuleAddFeedback | null;
  added: boolean;
}

export type RuleSelection = Rule['type'] | 'none';

export interface RuleUpdateResult {
  rules: Rule[];
  feedback: RuleAddFeedback | null;
  changed: boolean;
}

export interface RuleSummaryTarget {
  participantId: string;
  name?: string;
}

export interface ParticipantRuleSummary {
  mustGiveTo: RuleSummaryTarget | null;
  mustNotGiveTo: RuleSummaryTarget[];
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

export function setRuleForTarget(
  rules: Rule[],
  targetParticipantId: string,
  selection: RuleSelection
): RuleUpdateResult {
  const remainingRules = rules.filter(rule =>
    rule.targetParticipantId !== targetParticipantId
  );

  if (selection === 'none') {
    const changed = remainingRules.length !== rules.length;
    return {
      rules: changed ? remainingRules : rules,
      feedback: null,
      changed,
    };
  }

  const result = addRuleToList(remainingRules, selection, targetParticipantId);
  if (result.feedback) {
    return { rules, feedback: result.feedback, changed: false };
  }
  if (!result.added) {
    return { rules, feedback: null, changed: false };
  }

  return {
    rules: result.rules,
    feedback: null,
    changed: true,
  };
}

export function getParticipantRuleSummary(
  participants: Record<string, Participant>,
  participantId: string
): ParticipantRuleSummary {
  const participant = participants[participantId];
  const summarizeTarget = (targetParticipantId: string): RuleSummaryTarget => ({
    participantId: targetParticipantId,
    name: participants[targetParticipantId]?.name,
  });

  const mustRule = participant.rules.find(rule => rule.type === 'must');
  return {
    mustGiveTo: mustRule
      ? summarizeTarget(mustRule.targetParticipantId)
      : null,
    mustNotGiveTo: participant.rules
      .filter(rule => rule.type === 'mustNot')
      .map(rule => summarizeTarget(rule.targetParticipantId)),
  };
}
