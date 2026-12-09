import { useState } from 'react';
import { ArrowsClockwise, Plus, UsersThree } from "@phosphor-icons/react";
import { GroupRestriction, Participant, ParticipantGroup } from '../types';
import type { ConfigurationStep } from '../types';
import { useTranslation } from 'react-i18next';
import { ParticipantRow } from './ParticipantRow';
import { ParticipantsTextView } from './ParticipantsTextView';
import { produce } from 'immer';
import {
  getBlockedReceiverDiagnostics,
  getCandidateReceiverDiagnostics,
  getParticipantsWithoutCandidateReceivers,
  getSharedSoleReceiverBottlenecks,
  hasValidPairing,
} from '../utils/generatePairs';
import {
  getGroupPairingCombinationCounts,
  setParticipantGroupMembership,
} from '../utils/groups';

type ParticipantsListStep = Extract<ConfigurationStep, 'participants' | 'groups' | 'rules' | 'review'>;

interface ParticipantsListProps {
  participants: Record<string, Participant>;
  groups: ParticipantGroup[];
  groupRestrictions: GroupRestriction[];
  step: ParticipantsListStep;
  isTextView: boolean;
  onChangeParticipants: (newParticipants: Record<string, Participant>) => void;
  onManageGroups: () => void;
  onOpenRules: (participantName: string) => void;
  onGeneratePairs: () => void;
}

export function ParticipantsList({
  participants,
  groups,
  groupRestrictions,
  step,
  isTextView,
  onChangeParticipants,
  onManageGroups,
  onOpenRules,
  onGeneratePairs,
}: ParticipantsListProps) {
  const { t } = useTranslation();
  const [nextParticipantId, setNextParticipantId] = useState(() => crypto.randomUUID());
  const participantValues = Object.values(participants);
  const participantCount = participantValues.filter(participant => participant.name.trim()).length;
  const individualRuleCount = participantValues.reduce(
    (count, participant) => count + participant.rules.length,
    0
  );
  const groupPairingCombinationCounts = getGroupPairingCombinationCounts(groups, groupRestrictions);
  const groupMembershipSummaries = groups.map(group => ({
    groupName: group.name,
    members: participantValues
      .filter(participant => participant.groupIds?.includes(group.id))
      .map(participant => participant.name),
  }));
  const individualRestrictionSummaries = participantValues.flatMap(giver =>
    giver.rules.map(rule => ({
      type: rule.type,
      giverName: giver.name,
      receiverName: participants[rule.targetParticipantId]?.name,
    }))
  );
  const participantsWithoutCandidateReceivers = getParticipantsWithoutCandidateReceivers(
    participants,
    groupRestrictions
  );
  const hasValidAssignment = participantCount >= 2 && hasValidPairing(
    participants,
    groupRestrictions
  );
  const candidateReceiverDiagnostics = participantCount >= 2 && !hasValidAssignment
    ? getCandidateReceiverDiagnostics(participants, groupRestrictions)
    : [];
  const blockedReceiverDiagnostics = participantCount >= 2 && !hasValidAssignment
    ? getBlockedReceiverDiagnostics(participants, groupRestrictions)
    : [];
  const blockedReceiversByGiver = new Map(
    blockedReceiverDiagnostics.map(({ giverId, blockedReceivers }) => [giverId, blockedReceivers])
  );
  const sharedSoleReceiverBottlenecks = getSharedSoleReceiverBottlenecks(
    candidateReceiverDiagnostics
  );
  const problematicParticipantIds = new Set([
    ...participantsWithoutCandidateReceivers,
    ...sharedSoleReceiverBottlenecks.flatMap(({ receiverId, giverIds }) => [
      receiverId,
      ...giverIds,
    ]),
  ]);
  const participantsList = step === 'participants'
    ? [...participantValues, { id: nextParticipantId, name: '', rules: [] }]
    : participantValues;

  const updateParticipant = (id: string, name: string) => {
    if (id === nextParticipantId) {
      setNextParticipantId(crypto.randomUUID());
    }

    onChangeParticipants(produce(participants, draft => {
      draft[id] ??= { id, name, rules: [] };
      draft[id].name = name;
    }));
  };

  const removeParticipant = (id: string) => {
    onChangeParticipants(produce(participants, draft => {
      delete draft[id];

      for (const participant of Object.values(draft)) {
        participant.rules = participant.rules.filter(rule =>
          rule.targetParticipantId !== id
        );
      }
    }));
  };

  const updateParticipantGroup = (participantId: string, groupId: string, isSelected: boolean) => {
    onChangeParticipants(setParticipantGroupMembership(
      participants,
      participantId,
      groupId,
      isSelected
    ));
  };

  return (
    <div className="space-y-4">
      {step === 'participants' && (
        <p className="text-sm text-gray-600">{t('configuration.participantsHelp')}</p>
      )}

      {step === 'groups' && (
        <>
          <div className="space-y-2">
            <p className="text-sm text-gray-600">{t('configuration.groupsHelp')}</p>
            <button
              type="button"
              onClick={onManageGroups}
              className="flex w-full items-center justify-center gap-2 rounded-lg border-2 border-blue-700 bg-blue-700 px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:border-blue-800 hover:bg-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              <Plus size={18} weight="bold" />
              <UsersThree size={20} weight="bold" />
              {t('groups.manageGroups', { count: groups.length })}
            </button>
          </div>
          {groups.length === 0 && (
            <p className="rounded bg-blue-50 p-3 text-sm text-blue-900">{t('configuration.noGroupsYet')}</p>
          )}
        </>
      )}

      {step === 'rules' && (
        <p className="text-sm text-gray-600">{t('configuration.rulesHelp')}</p>
      )}

      {step === 'participants' && isTextView ? (
        <ParticipantsTextView
          participants={participants}
          onChangeParticipants={onChangeParticipants}
        />
      ) : step !== 'review' ? (
        <div className="space-y-3">
          {participantsList.map((participant, index) => (
            <ParticipantRow
              key={participant.id}
              participant={participant}
              groups={groups}
              showGroups={step === 'groups'}
              showRules={step === 'rules'}
              participantIndex={index}
              isLast={step === 'participants' && index === participantValues.length}
              onNameChange={name => updateParticipant(participant.id, name)}
              onOpenRules={() => onOpenRules(participant.id)}
              onRemove={() => removeParticipant(participant.id)}
              onToggleGroup={(groupId, isSelected) =>
                updateParticipantGroup(participant.id, groupId, isSelected)
              }
            />
          ))}
        </div>
      ) : (
        <section className="space-y-3 rounded-lg bg-gray-50 p-4">
          <h3 className="text-lg font-semibold">{t('configuration.reviewTitle')}</h3>
          <p className="text-sm text-gray-600">{t('configuration.reviewHelp')}</p>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded bg-white p-3">
              <dt className="text-gray-500">{t('configuration.participantCount')}</dt>
              <dd className="text-lg font-semibold">{participantCount}</dd>
            </div>
            <div className="rounded bg-white p-3">
              <dt className="text-gray-500">{t('configuration.groupCount')}</dt>
              <dd className="text-lg font-semibold">{groups.length}</dd>
            </div>
            <div className="rounded bg-white p-3">
              <dt className="text-gray-500">{t('configuration.groupRestrictionCount')}</dt>
              <dd className="text-lg font-semibold">
                {t('groups.blockedOfTotal', {
                  blocked: groupPairingCombinationCounts.blocked,
                  total: groupPairingCombinationCounts.total,
                })}
              </dd>
            </div>
            <div className="rounded bg-white p-3">
              <dt className="text-gray-500">{t('configuration.individualRuleCount')}</dt>
              <dd className="text-lg font-semibold">{individualRuleCount}</dd>
            </div>
          </dl>
          <div className="space-y-3">
            {groups.length > 0 && (
              <section className="rounded bg-white p-3">
                <h4 className="mb-2 font-semibold">{t('configuration.groupMembershipSummary')}</h4>
                <ul className="list-disc space-y-1 pl-5 text-sm text-gray-700">
                  {groupMembershipSummaries.map(({ groupName, members }) => (
                    <li key={groupName}>
                      {t('configuration.groupMembers', {
                        group: groupName,
                        members: members.length > 0
                          ? members.join(', ')
                          : t('configuration.noGroupMembers'),
                      })}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section className="rounded bg-white p-3">
              <h4 className="mb-2 font-semibold">{t('configuration.groupRestrictionsSummary')}</h4>
              {groupRestrictions.length > 0 ? (
                <ul className="list-disc space-y-1 pl-5 text-sm text-gray-700">
                  {groupRestrictions.map((restriction, index) => (
                    <li key={`${restriction.giverGroupId}-${restriction.receiverGroupId}-${index}`}>
                      {t('configuration.blockedGroupPair', {
                        giverGroup: groups.find(group => group.id === restriction.giverGroupId)?.name
                          || t('configuration.unknownGroup'),
                        receiverGroup: groups.find(group => group.id === restriction.receiverGroupId)?.name
                          || t('configuration.unknownGroup'),
                      })}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-gray-600">{t('configuration.noGroupRestrictions')}</p>
              )}
            </section>

            <section className="rounded bg-white p-3">
              <h4 className="mb-2 font-semibold">{t('configuration.individualRestrictionsSummary')}</h4>
              {individualRestrictionSummaries.length > 0 ? (
                <ul className="list-disc space-y-1 pl-5 text-sm text-gray-700">
                  {individualRestrictionSummaries.map((restriction, index) => (
                    <li key={`${restriction.giverName}-${restriction.receiverName}-${index}`}>
                      {t(restriction.type === 'must'
                        ? 'configuration.mustPairSummary'
                        : 'configuration.mustNotPairSummary', {
                        giver: restriction.giverName || t('participants.enterName'),
                        receiver: restriction.receiverName || t('configuration.unknownParticipant'),
                      })}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-gray-600">{t('configuration.noIndividualRestrictions')}</p>
              )}
            </section>
          </div>
          {participantCount < 2 && (
            <p role="alert" className="rounded bg-red-50 p-3 text-sm text-red-700">
              {t('errors.needMoreParticipants')}
            </p>
          )}
          {participantCount >= 2 && !hasValidAssignment && (
            <section role="alert" className="space-y-2 rounded bg-amber-50 p-3 text-sm text-amber-900">
              <p>{t('errors.noValidAssignment')}</p>
              {participantsWithoutCandidateReceivers.length > 0 ? (
                <>
                  <p>{t('configuration.noReceiverOptions')}</p>
                  <ul className="list-disc pl-5">
                    {participantsWithoutCandidateReceivers.map(participantId => (
                      <li key={participantId}>
                        <span className="rounded bg-red-100 px-2 py-0.5 font-semibold text-red-800">
                          {participants[participantId].name.trim() || participantId}
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <p>{t('configuration.receiverOptionsConflict')}</p>
              )}
              {sharedSoleReceiverBottlenecks.length > 0 && (
                <div className="space-y-2 rounded border border-amber-300 bg-white p-3">
                  <p className="font-semibold">{t('configuration.sharedSoleReceiverTitle')}</p>
                  {sharedSoleReceiverBottlenecks.map(({ receiverId, giverIds }) => (
                    <p key={receiverId}>
                      {t('configuration.sharedSoleReceiver', {
                        givers: giverIds
                          .map(giverId => participants[giverId].name.trim() || giverId)
                          .join(', '),
                        receiver: participants[receiverId].name.trim() || receiverId,
                      })}
                    </p>
                  ))}
                  {groups.length > 0 && (
                    <button
                      type="button"
                      onClick={onManageGroups}
                      className="rounded border border-amber-400 px-2 py-1 font-medium hover:bg-amber-50"
                    >
                      {t('configuration.reviewGroupRules')}
                    </button>
                  )}
                </div>
              )}
              {candidateReceiverDiagnostics.length > 0 ? (
                <details className="rounded border border-amber-200 bg-white p-2">
                  <summary className="cursor-pointer font-medium">
                    {t('configuration.receiverOptionsDetails')}
                  </summary>
                  <p className="mt-2 text-gray-700">
                    {t('configuration.receiverOptionsHelp')}
                  </p>
                  <ul className="mt-2 space-y-1 text-gray-800">
                    {candidateReceiverDiagnostics.map(({ giverId, receiverIds }) => {
                      const giverName = participants[giverId].name.trim() || giverId;
                      const blockedReceivers = blockedReceiversByGiver.get(giverId) ?? [];
                      const hasGroupBlocks = blockedReceivers.some(({ reasons }) =>
                        reasons.some(reason => reason.type === 'group')
                      );
                      const hasIndividualBlocks = blockedReceivers.some(({ reasons }) =>
                        reasons.some(reason => reason.type === 'must' || reason.type === 'mustNot')
                      );

                      return (
                        <li key={giverId} className="rounded bg-gray-50 p-2">
                          <section>
                            <p className={`font-medium ${
                              problematicParticipantIds.has(giverId) ? 'text-red-800' : ''
                            }`}>
                              {giverName}
                            </p>
                            <p className="mt-1 text-xs font-medium text-gray-600">
                              {t('configuration.allowedReceivers')}
                            </p>
                            <div className="mt-1 flex flex-wrap gap-1">
                              {receiverIds.length > 0 ? (
                                receiverIds.map(receiverId => (
                                  <span
                                    key={receiverId}
                                    className={`rounded-full px-2 py-0.5 text-xs ${
                                      problematicParticipantIds.has(receiverId)
                                        ? 'bg-red-100 font-semibold text-red-800'
                                        : 'bg-gray-200 text-gray-700'
                                    }`}
                                  >
                                    {participants[receiverId].name.trim() || receiverId}
                                  </span>
                                ))
                              ) : (
                                <span className="font-medium text-red-700">
                                  {t('configuration.noAllowedReceivers')}
                                </span>
                              )}
                            </div>
                            {blockedReceivers.length > 0 && (
                              <>
                                <p className="mt-2 text-xs font-medium text-gray-600">
                                  {t('configuration.blockedReceivers')}
                                </p>
                                <ul className="mt-1 space-y-2 text-sm">
                                  {blockedReceivers.map(({ receiverId, reasons }) => (
                                    <li key={receiverId} className="rounded border border-gray-200 bg-white p-2">
                                      <p className={`font-medium ${
                                        problematicParticipantIds.has(receiverId) ? 'text-red-800' : ''
                                      }`}>
                                        {participants[receiverId].name.trim() || receiverId}
                                      </p>
                                      <ul className="list-disc space-y-1 pl-5 text-gray-700">
                                        {reasons.map((reason, index) => {
                                          if (reason.type === 'group') {
                                            return reason.blockedPairs.map(pair => (
                                              <li key={`${pair.giverGroupId}-${pair.receiverGroupId}-${index}`}>
                                                {t('configuration.groupCombinationBlocked', {
                                                  giverGroup: groups.find(group => group.id === pair.giverGroupId)?.name
                                                    || t('configuration.unknownGroup'),
                                                  receiverGroup: groups.find(group => group.id === pair.receiverGroupId)?.name
                                                    || t('configuration.unknownGroup'),
                                                })}
                                              </li>
                                            ));
                                          }

                                          if (reason.type === 'must') {
                                            return (
                                              <li key={`must-${index}`}>
                                                {t('configuration.mustRuleBlocksReceiver', {
                                                  required: reason.requiredReceiverIds
                                                    .map(id => participants[id]?.name || t('configuration.unknownParticipant'))
                                                    .join(', '),
                                                })}
                                              </li>
                                            );
                                          }

                                          return (
                                            <li key={`must-not-${index}`}>
                                              {t('configuration.mustNotRuleBlocksReceiver')}
                                            </li>
                                          );
                                        })}
                                      </ul>
                                    </li>
                                  ))}
                                </ul>
                              </>
                            )}
                            {(hasGroupBlocks || hasIndividualBlocks) && (
                              <div className="mt-2 flex flex-wrap gap-2">
                                {hasGroupBlocks && (
                                  <button
                                    type="button"
                                    onClick={onManageGroups}
                                    className="rounded border border-gray-300 px-2 py-1 text-xs font-medium hover:bg-gray-100"
                                  >
                                    {t('configuration.reviewGroupRules')}
                                  </button>
                                )}
                                {hasIndividualBlocks && (
                                  <button
                                    type="button"
                                    onClick={() => onOpenRules(giverId)}
                                    className="rounded border border-gray-300 px-2 py-1 text-xs font-medium hover:bg-gray-100"
                                  >
                                    {t('configuration.reviewIndividualRules', { name: giverName })}
                                  </button>
                                )}
                              </div>
                            )}
                          </section>
                        </li>
                      );
                    })}
                  </ul>
                </details>
              ) : (
                <p>{t('configuration.receiverOptionsUnavailable')}</p>
              )}
            </section>
          )}
          <button
            type="button"
            onClick={onGeneratePairs}
            disabled={participantCount < 2}
            className="flex w-full items-center justify-center gap-2 rounded bg-green-500 p-2 text-white hover:bg-green-600 disabled:cursor-not-allowed disabled:bg-gray-400"
          >
            <ArrowsClockwise size={20} weight="bold" />
            {t('participants.generatePairs')}
          </button>
        </section>
      )}

    </div>
  );
}
