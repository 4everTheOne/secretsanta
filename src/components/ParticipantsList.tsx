import { useState } from 'react';
import { ArrowsClockwise, UsersThree } from "@phosphor-icons/react";
import { GroupRestriction, Participant, ParticipantGroup } from '../types';
import type { ConfigurationStep } from '../types';
import { useTranslation } from 'react-i18next';
import { ParticipantRow } from './ParticipantRow';
import { ParticipantsTextView } from './ParticipantsTextView';
import { produce } from 'immer';
import { setParticipantGroupMembership } from '../utils/groups';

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
              className="flex w-full items-center justify-center gap-2 rounded border border-gray-300 bg-white p-2 text-sm text-gray-700 hover:bg-gray-50"
            >
              <UsersThree size={18} weight="bold" />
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
              <dd className="text-lg font-semibold">{groupRestrictions.length}</dd>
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
