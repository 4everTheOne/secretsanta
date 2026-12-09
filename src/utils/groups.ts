import { produce } from 'immer';
import { GroupRestriction, Participant, ParticipantGroup } from '../types';

export type GroupNameError = 'groups.nameRequired' | 'groups.nameExists';

export function getGroupPairingCombinationCounts(
  groups: ParticipantGroup[],
  restrictions: GroupRestriction[]
): { blocked: number; total: number } {
  const blocked = groups.reduce(
    (count, giverGroup) =>
      count + groups.filter(receiverGroup =>
        restrictions.some(restriction =>
          restriction.giverGroupId === giverGroup.id &&
          restriction.receiverGroupId === receiverGroup.id
        )
      ).length,
    0
  );

  return { blocked, total: groups.length ** 2 };
}

export function validateGroupName(
  name: string,
  groups: ParticipantGroup[]
): GroupNameError | null {
  const trimmedName = name.trim();
  if (!trimmedName) {
    return 'groups.nameRequired';
  }

  if (groups.some(group =>
    group.name.localeCompare(trimmedName, undefined, { sensitivity: 'accent' }) === 0
  )) {
    return 'groups.nameExists';
  }

  return null;
}

export function setGroupPairAllowed(
  restrictions: GroupRestriction[],
  giverGroupId: string,
  receiverGroupId: string,
  allowed: boolean
): GroupRestriction[] {
  const isBlocked = restrictions.some(restriction =>
    restriction.giverGroupId === giverGroupId &&
    restriction.receiverGroupId === receiverGroupId
  );

  if (allowed === !isBlocked) {
    return restrictions;
  }

  return allowed
    ? restrictions.filter(restriction =>
        restriction.giverGroupId !== giverGroupId ||
        restriction.receiverGroupId !== receiverGroupId
      )
    : [...restrictions, { giverGroupId, receiverGroupId }];
}

export function setParticipantGroupMembership(
  participants: Record<string, Participant>,
  participantId: string,
  groupId: string,
  isSelected: boolean
): Record<string, Participant> {
  const participant = participants[participantId];
  if (!participant || (participant.groupIds?.includes(groupId) ?? false) === isSelected) {
    return participants;
  }

  return produce(participants, draft => {
    const currentGroupIds = draft[participantId].groupIds ?? [];
    const nextGroupIds = isSelected
      ? [...currentGroupIds, groupId]
      : currentGroupIds.filter(id => id !== groupId);
    draft[participantId].groupIds = nextGroupIds.length > 0 ? nextGroupIds : undefined;
  });
}

export function removeGroupFromConfiguration(
  groupId: string,
  groups: ParticipantGroup[],
  restrictions: GroupRestriction[],
  participants: Record<string, Participant>
): {
  groups: ParticipantGroup[];
  restrictions: GroupRestriction[];
  participants: Record<string, Participant>;
} {
  return {
    groups: groups.filter(group => group.id !== groupId),
    restrictions: restrictions.filter(restriction =>
      restriction.giverGroupId !== groupId &&
      restriction.receiverGroupId !== groupId
    ),
    participants: produce(participants, draft => {
      for (const participant of Object.values(draft)) {
        participant.groupIds = participant.groupIds?.filter(id => id !== groupId);
        if (participant.groupIds?.length === 0) {
          delete participant.groupIds;
        }
      }
    }),
  };
}
