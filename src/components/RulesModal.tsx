import { useState, useEffect } from "react";
import { X } from "@phosphor-icons/react";
import type { Participant } from '../types';
import { useTranslation } from 'react-i18next';
import { produce } from "immer";
import { getParticipantRuleSummary, setRuleForTarget } from '../utils/rules';
import type { RuleSelection } from '../utils/rules';

interface RulesModalProps {
  isOpen: boolean;
  onClose: () => void;
  participantId: string;
  participants: Record<string, Participant>;
  onChangeParticipants: (newParticipants: Record<string, Participant>) => void;
}

export function RulesModal({
  isOpen,
  onClose,
  participantId,
  participants,
  onChangeParticipants,
}: RulesModalProps) {
  const { t } = useTranslation();
  const participant = participants[participantId];
  const [localParticipants, setLocalParticipants] = useState(participants);
  const [localHint, setLocalHint] = useState<string>(participant.hint || '');
  const [selectedTargetId, setSelectedTargetId] = useState<string | null>(null);
  const [ruleFeedback, setRuleFeedback] = useState<
    {
      giverId: string;
      receiverId: string;
      key: 'rules.onlyOneMustRule' | 'rules.removeOtherRuleTypeFirst';
    } | null
  >(null);

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      return () => {
        document.removeEventListener('keydown', handleEscape);
      };
    }
  }, [isOpen, onClose]);

  const availableParticipants = Object.values(participants).filter(candidate =>
    candidate.id !== participantId
  );

  const setDirectionRule = (
    giverId: string,
    receiverId: string,
    selection: RuleSelection
  ) => {
    const result = setRuleForTarget(
      localParticipants[giverId].rules,
      receiverId,
      selection
    );
    if (result.feedback) {
      setRuleFeedback({ giverId, receiverId, key: result.feedback });
      return;
    }

    if (!result.changed) {
      setRuleFeedback(null);
      return;
    }

    setLocalParticipants(produce(localParticipants, draft => {
      draft[giverId].rules = result.rules;
    }));
    setRuleFeedback(null);
  };

  const removeRuleForTarget = (targetParticipantId: string) => {
    setLocalParticipants(produce(localParticipants, draft => {
      draft[participantId].rules = draft[participantId].rules.filter(
        rule => rule.targetParticipantId !== targetParticipantId
      );
    }));
    setRuleFeedback(null);
  };

  const clearRules = () => {
    setLocalParticipants(produce(localParticipants, draft => {
      draft[participantId].rules = [];
    }));
    setRuleFeedback(null);
  };

  const handleSave = () => {
    onChangeParticipants(produce(localParticipants, draft => {
      draft[participantId].hint = localHint || undefined;
    }));
    onClose();
  };

  if (!isOpen)
      return null;

  const renderRuleSelect = (giverId: string, receiverId: string) => {
    const rule = localParticipants[giverId].rules.find(
      candidate => candidate.targetParticipantId === receiverId
    );
    const selectionId = `rule-${giverId}-${receiverId}`;
    const feedback = ruleFeedback?.giverId === giverId &&
      ruleFeedback.receiverId === receiverId
      ? ruleFeedback
      : null;

    return (
      <div>
        <label className="sr-only" htmlFor={selectionId}>
          {t('rules.matrixRuleLabel', {
            giver: localParticipants[giverId].name,
            receiver: localParticipants[receiverId].name,
          })}
        </label>
        <select
          id={selectionId}
          value={rule?.type || 'none'}
          aria-describedby={feedback ? `${selectionId}-error` : undefined}
          onChange={event => {
            const value = event.target.value;
            const selection: RuleSelection = value === 'must' || value === 'mustNot'
              ? value
              : 'none';
            setDirectionRule(giverId, receiverId, selection);
          }}
          className="w-full min-w-36 rounded border border-gray-300 bg-white p-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
        >
          <option value="none">{t('rules.noRestriction')}</option>
          <option value="must">{t('rules.mustGive')}</option>
          <option value="mustNot">{t('rules.mustNotGive')}</option>
        </select>
        {feedback && (
          <p
            id={`${selectionId}-error`}
            role="alert"
            className="mt-1 max-w-48 text-xs text-amber-800"
          >
            {t(feedback.key)}
          </p>
        )}
      </div>
    );
  };

  const selectedTarget = selectedTargetId
    ? participants[selectedTargetId]
    : undefined;
  const ruleSummary = getParticipantRuleSummary(localParticipants, participantId);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black bg-opacity-50 p-4">
      <div className="my-auto w-full max-w-2xl rounded-lg bg-white p-6">
        <h2 className="mb-4 text-xl font-bold">
          {t('rules.title', { name: participant.name })}
        </h2>

        <section
          aria-live="polite"
          className="mb-5 rounded-lg border border-blue-100 bg-blue-50 p-3"
        >
          <div className="mb-1 flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-blue-900">
              {t('rules.summaryTitle')}
            </h3>
            {(ruleSummary.mustGiveTo || ruleSummary.mustNotGiveTo.length > 0) && (
              <button
                type="button"
                onClick={clearRules}
                className="rounded px-1.5 py-0.5 text-xs font-medium text-blue-700 hover:bg-blue-100 hover:text-blue-900"
              >
                {t('rules.clearAll')}
              </button>
            )}
          </div>
          {ruleSummary.mustGiveTo || ruleSummary.mustNotGiveTo.length > 0 ? (
            <ul className="list-inside list-disc space-y-1 text-sm text-blue-900">
              {ruleSummary.mustGiveTo && (
                <li>
                  <div className="flex items-start justify-between gap-2">
                    <span>
                      {t('rules.summaryOnlyAllowed', {
                        giver: participant.name,
                        receiver: ruleSummary.mustGiveTo.name ||
                          t('configuration.unknownParticipant'),
                      })}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeRuleForTarget(ruleSummary.mustGiveTo!.participantId)}
                      className="shrink-0 rounded p-0.5 text-blue-700 hover:bg-blue-200 hover:text-blue-900"
                      aria-label={t('rules.removeRuleFor', {
                        name: ruleSummary.mustGiveTo.name ||
                          t('configuration.unknownParticipant'),
                      })}
                      title={t('rules.removeRuleFor', {
                        name: ruleSummary.mustGiveTo.name ||
                          t('configuration.unknownParticipant'),
                      })}
                    >
                      <X size={14} weight="bold" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              )}
              {ruleSummary.mustNotGiveTo.length > 0 && (
                <li>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span>{t('rules.summaryCannotGiveTo', { giver: participant.name })}</span>
                    {ruleSummary.mustNotGiveTo.map(target => {
                      const targetName = target.name ||
                        t('configuration.unknownParticipant');

                      return (
                        <span
                          key={target.participantId}
                          className="inline-flex items-center gap-1 rounded-full bg-blue-100 py-0.5 pl-2 pr-1 text-xs font-medium text-blue-900"
                        >
                          {targetName}
                          <button
                            type="button"
                            onClick={() => removeRuleForTarget(target.participantId)}
                            className="rounded-full p-0.5 text-blue-700 hover:bg-blue-200 hover:text-blue-900"
                            aria-label={t('rules.removeRuleFor', { name: targetName })}
                            title={t('rules.removeRuleFor', { name: targetName })}
                          >
                            <X size={12} weight="bold" aria-hidden="true" />
                          </button>
                        </span>
                      );
                    })}
                  </div>
                </li>
              )}
            </ul>
          ) : (
            <p className="text-sm text-blue-900">
              {t('rules.noRestrictionsSummary', { name: participant.name })}
            </p>
          )}
        </section>

        <div className="mb-6">
          <label className="mb-2 block text-sm font-medium text-gray-700">
            {t('rules.hintLabel')}
          </label>
          <input
            type="text"
            value={localHint}
            onChange={(e) => setLocalHint(e.target.value)}
            placeholder={t('rules.hintPlaceholder')}
            className="w-full rounded border p-2 focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="mb-6">
          <h3 className="mb-2 text-sm font-semibold text-gray-700">{t('rules.availableParticipants')}</h3>
          <p className="mb-3 text-sm text-gray-600">{t('rules.pairEditorHelp')}</p>
          {availableParticipants.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {availableParticipants.map(candidate => (
                <button
                  key={candidate.id}
                  type="button"
                  onClick={() => {
                    setSelectedTargetId(selectedTargetId === candidate.id ? null : candidate.id);
                    setRuleFeedback(null);
                  }}
                  aria-pressed={selectedTargetId === candidate.id}
                  className={`rounded-full border px-3 py-1.5 text-sm ${
                    selectedTargetId === candidate.id
                      ? 'border-blue-600 bg-blue-100 text-blue-900'
                      : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  {candidate.name}
                </button>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-500">{t('rules.noAvailableParticipants')}</p>
          )}
        </div>

        {selectedTarget && (
          <section className="mb-6 rounded-lg border border-gray-200 bg-gray-50 p-3">
            <h3 className="mb-1 text-sm font-semibold text-gray-800">
              {t('rules.matrixTitle', {
                first: participant.name,
                second: selectedTarget.name,
              })}
            </h3>
            <p className="mb-2 text-xs text-gray-600">{t('rules.matrixHelp')}</p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[30rem] border-separate border-spacing-2 text-sm">
                <caption className="sr-only">
                  {t('rules.matrixTitle', {
                    first: participant.name,
                    second: selectedTarget.name,
                  })}
                </caption>
                <thead>
                  <tr>
                    <th scope="col" className="px-2 py-1 text-left font-medium text-gray-600">
                      {t('rules.giver')}
                    </th>
                    <th scope="col" className="px-2 py-1 text-left font-medium text-gray-600">
                      {t('rules.toParticipant', { name: participant.name })}
                    </th>
                    <th scope="col" className="px-2 py-1 text-left font-medium text-gray-600">
                      {t('rules.toParticipant', { name: selectedTarget.name })}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th scope="row" className="whitespace-nowrap px-2 py-1 text-left font-medium text-gray-800">
                      {participant.name}
                    </th>
                    <td className="rounded bg-gray-100 px-2 py-1 text-center text-gray-400">
                      <span aria-label={t('rules.selfPairNotAllowed', { name: participant.name })}>—</span>
                    </td>
                    <td>{renderRuleSelect(participantId, selectedTarget.id)}</td>
                  </tr>
                  <tr>
                    <th scope="row" className="whitespace-nowrap px-2 py-1 text-left font-medium text-gray-800">
                      {selectedTarget.name}
                    </th>
                    <td>{renderRuleSelect(selectedTarget.id, participantId)}</td>
                    <td className="rounded bg-gray-100 px-2 py-1 text-center text-gray-400">
                      <span aria-label={t('rules.selfPairNotAllowed', { name: selectedTarget.name })}>—</span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        )}

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-gray-600 hover:text-gray-800"
          >
            {t('rules.cancel')}
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="rounded bg-green-500 px-4 py-2 text-white hover:bg-green-600"
          >
            {t('rules.saveRules')}
          </button>
        </div>
      </div>
    </div>
  );
}
