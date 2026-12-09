import { GroupRestriction, Participant, Rule } from "../types";

export function checkRules(rules: Rule[]): string | null {
  const mustRules = rules.filter(r => r.type === 'must');
  if (mustRules.length > 1) {
    return 'errors.multipleMustRules';
  } else if (mustRules.length === 1) {
    if (rules.some(r => r.type === 'mustNot' && r.targetParticipantId === mustRules[0].targetParticipantId)) {
      return 'errors.conflictingRules';
    }
  }

  return null;
}

export function generateGenerationHash(
  participants: Record<string, Participant>,
  groupRestrictions: GroupRestriction[] = []
): string {
  const participantData = Object.values(participants).map(p => ({
    id: p.id,
    name: p.name,
    rules: p.rules,
    hint: p.hint,
    ...(p.groupIds?.length ? {groupIds: p.groupIds} : {}),
  }));

  if (groupRestrictions.length === 0) {
    return JSON.stringify(participantData);
  }

  return JSON.stringify({
    participants: participantData,
    groupRestrictions,
  });
}

export type GeneratedPairs = {
  hash: string;
  pairings: {
    giver: {id: string; name: string};
    receiver: {id: string; name: string};
  }[];
};

export function isGroupPairAllowed(
  giver: Participant,
  receiver: Participant,
  groupRestrictions: GroupRestriction[]
): boolean {
  const giverGroupIds = giver.groupIds ?? [];
  const receiverGroupIds = receiver.groupIds ?? [];

  if (giverGroupIds.length === 0 || receiverGroupIds.length === 0) {
    return true;
  }

  return giverGroupIds.some(giverGroupId =>
    receiverGroupIds.some(receiverGroupId =>
      !groupRestrictions.some(restriction =>
        restriction.giverGroupId === giverGroupId &&
        restriction.receiverGroupId === receiverGroupId
      )
    )
  );
}

function getCandidateReceivers(
  participants: Record<string, Participant>,
  groupRestrictions: GroupRestriction[] = []
): Map<string, Set<string>> | null {
  const participantIds = Object.keys(participants);

  if (participantIds.length < 2) {
    return null;
  }

  for (const participant of Object.values(participants)) {
    if (
      checkRules(participant.rules) ||
      participant.rules.some(rule =>
        rule.type === 'must' && rule.targetParticipantId === participant.id
      )
    ) {
      return null;
    }
  }

  const candidateReceiversByGiver = new Map<string, Set<string>>();
  for (const giverId of participantIds) {
    const giver = participants[giverId];

    const candidates = new Set(participantIds.filter(id =>
      id !== giverId &&
      isGroupPairAllowed(giver, participants[id], groupRestrictions)
    ));
    
    const mustRule = giver.rules.find(r => r.type === 'must');
    if (mustRule) {
      candidates.clear();
      const receiver = participants[mustRule.targetParticipantId];
      if (receiver && isGroupPairAllowed(giver, receiver, groupRestrictions)) {
        candidates.add(mustRule.targetParticipantId);
      }
    } else {
      // Remove MUST NOT targets from candidates
      giver.rules
        .filter(r => r.type === 'mustNot')
        .forEach(r => candidates.delete(r.targetParticipantId));
    }

    candidateReceiversByGiver.set(giverId, candidates);
  }

  return candidateReceiversByGiver;
}

export function hasValidPairing(
  participants: Record<string, Participant>,
  groupRestrictions: GroupRestriction[] = []
): boolean {
  const candidateReceiversByGiver = getCandidateReceivers(participants, groupRestrictions);
  if (!candidateReceiversByGiver) {
    return false;
  }

  const giverIds = Array.from(candidateReceiversByGiver.keys()).sort(
    (a, b) => candidateReceiversByGiver.get(a)!.size - candidateReceiversByGiver.get(b)!.size
  );
  const giverByReceiver = new Map<string, string>();

  const canAssignReceiver = (giverId: string, visitedReceivers: Set<string>): boolean => {
    for (const receiverId of candidateReceiversByGiver.get(giverId)!) {
      if (visitedReceivers.has(receiverId)) {
        continue;
      }

      visitedReceivers.add(receiverId);
      const currentGiverId = giverByReceiver.get(receiverId);
      if (currentGiverId === undefined || canAssignReceiver(currentGiverId, visitedReceivers)) {
        giverByReceiver.set(receiverId, giverId);
        return true;
      }
    }

    return false;
  };

  return giverIds.every(giverId => canAssignReceiver(giverId, new Set()));
}

export function getParticipantsWithoutCandidateReceivers(
  participants: Record<string, Participant>,
  groupRestrictions: GroupRestriction[] = []
): string[] {
  const candidateReceiversByGiver = getCandidateReceivers(participants, groupRestrictions);
  if (!candidateReceiversByGiver) {
    return [];
  }

  return Array.from(candidateReceiversByGiver)
    .filter(([, receivers]) => receivers.size === 0)
    .map(([giverId]) => giverId);
}

export function getCandidateReceiverDiagnostics(
  participants: Record<string, Participant>,
  groupRestrictions: GroupRestriction[] = []
): Array<{ giverId: string; receiverIds: string[] }> {
  const candidateReceiversByGiver = getCandidateReceivers(participants, groupRestrictions);
  if (!candidateReceiversByGiver) {
    return [];
  }

  return Array.from(candidateReceiversByGiver, ([giverId, receivers]) => ({
    giverId,
    receiverIds: Array.from(receivers),
  }));
}

export type ReceiverBlockReason =
  | { type: 'group'; blockedPairs: GroupRestriction[] }
  | { type: 'must'; requiredReceiverIds: string[] }
  | { type: 'mustNot' };

export function getBlockedReceiverDiagnostics(
  participants: Record<string, Participant>,
  groupRestrictions: GroupRestriction[] = []
): Array<{
  giverId: string;
  blockedReceivers: Array<{ receiverId: string; reasons: ReceiverBlockReason[] }>;
}> {
  const participantIds = Object.keys(participants);

  return participantIds.map(giverId => {
    const giver = participants[giverId];
    const giverGroupIds = giver.groupIds ?? [];
    const mustRuleTargets = giver.rules
      .filter(rule => rule.type === 'must')
      .map(rule => rule.targetParticipantId);

    const blockedReceivers = participantIds
      .filter(receiverId => receiverId !== giverId)
      .flatMap(receiverId => {
        const receiver = participants[receiverId];
        const receiverGroupIds = receiver.groupIds ?? [];
        const groupPairs = giverGroupIds.flatMap(giverGroupId =>
          receiverGroupIds.map(receiverGroupId => ({ giverGroupId, receiverGroupId }))
        );
        const blockedGroupPairs = groupPairs.filter(pair =>
          groupRestrictions.some(restriction =>
            restriction.giverGroupId === pair.giverGroupId &&
            restriction.receiverGroupId === pair.receiverGroupId
          )
        );
        const reasons: ReceiverBlockReason[] = [];

        if (groupPairs.length > 0 && blockedGroupPairs.length === groupPairs.length) {
          reasons.push({ type: 'group', blockedPairs: blockedGroupPairs });
        }
        if (mustRuleTargets.length > 0 && !mustRuleTargets.includes(receiverId)) {
          reasons.push({ type: 'must', requiredReceiverIds: mustRuleTargets });
        }
        if (giver.rules.some(rule =>
          rule.type === 'mustNot' && rule.targetParticipantId === receiverId
        )) {
          reasons.push({ type: 'mustNot' });
        }

        return reasons.length > 0 ? [{ receiverId, reasons }] : [];
      });

    return { giverId, blockedReceivers };
  });
}

export function getSharedSoleReceiverBottlenecks(
  diagnostics: Array<{ giverId: string; receiverIds: string[] }>
): Array<{ receiverId: string; giverIds: string[] }> {
  const giversBySoleReceiver = new Map<string, string[]>();

  for (const { giverId, receiverIds } of diagnostics) {
    if (receiverIds.length !== 1) {
      continue;
    }

    const [receiverId] = receiverIds;
    const givers = giversBySoleReceiver.get(receiverId) ?? [];
    givers.push(giverId);
    giversBySoleReceiver.set(receiverId, givers);
  }

  return Array.from(giversBySoleReceiver)
    .filter(([, giverIds]) => giverIds.length > 1)
    .map(([receiverId, giverIds]) => ({ receiverId, giverIds }));
}

export function generatePairs(
  participants: Record<string, Participant>,
  groupRestrictions: GroupRestriction[] = []
): GeneratedPairs | null {
  const participantIds = Object.keys(participants);
  const initialCandidateReceivers = getCandidateReceivers(participants, groupRestrictions);
  if (!initialCandidateReceivers) {
    return null;
  }

  // Find next giver with fewest options
  const findNextGiver = (candidateReceivers: Map<string, Set<string>>): string | null => {
    let minOptions = Infinity;
    let result: string | null = null;

    for (const [giverId, candidates] of candidateReceivers) {
      if (candidates.size < minOptions) {
        minOptions = candidates.size;
        result = giverId;
      }
    }

    return result;
  };

  pairingGenerations:
  for (let t = 0; t < 10; t++) {
    // Generate pairings
    const finalPairs = new Map<string, string>();
    const candidateReceivers = structuredClone(initialCandidateReceivers);

    while (candidateReceivers.size > 0) {
      const giverId = findNextGiver(candidateReceivers);
      if (!giverId) break;

      const candidates = candidateReceivers.get(giverId)!;
      if (candidates.size === 0) {
        continue pairingGenerations; // No valid receivers left for this giver
      }

      // Randomly select a receiver from candidates
      const receiverId = Array.from(candidates)[Math.floor(Math.random() * candidates.size)];
      finalPairs.set(giverId, receiverId);

      // Remove this receiver as an option for all remaining givers
      candidateReceivers.delete(giverId);
      for (const candidates of candidateReceivers.values()) {
        candidates.delete(receiverId);
      }
    }

    if (finalPairs.size !== participantIds.length) {
      continue pairingGenerations; // Not everyone got paired
    }

    const pairings = Array.from(finalPairs).map(([giverId, receiverId]) => ({
      giver: {
        id: giverId,
        name: participants[giverId].name
      },
      receiver: {
        id: receiverId,
        name: participants[receiverId].name
      }
    }));

    return {
      hash: generateGenerationHash(participants, groupRestrictions),
      pairings
    };
  }

  return null;
} 