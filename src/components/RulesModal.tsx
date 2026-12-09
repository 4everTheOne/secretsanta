import { useState, useEffect } from "react";
import type { DragEvent } from "react";
import { Link, LinkBreak, X } from "@phosphor-icons/react";
import { Participant, Rule } from '../types';
import { useTranslation } from 'react-i18next';
import { produce } from "immer";
import { addRuleToList } from '../utils/rules';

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
  const [localRules, setLocalRules] = useState<Rule[]>(participant.rules);
  const [localHint, setLocalHint] = useState<string>(participant.hint || '');
  const [selectedTargetId, setSelectedTargetId] = useState<string | null>(null);
  const [activeDropZone, setActiveDropZone] = useState<Rule['type'] | null>(null);
  const [ruleFeedback, setRuleFeedback] = useState<
    'rules.onlyOneMustRule' | 'rules.removeOtherRuleTypeFirst' | null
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

  const hasMustRule = localRules.some(rule => rule.type === 'must');
  const hasMustNotRule = localRules.some(rule => rule.type === 'mustNot');
  const availableParticipants = Object.values(participants).filter(candidate =>
    candidate.id !== participantId &&
    !localRules.some(rule => rule.targetParticipantId === candidate.id)
  );

  const addRule = (type: Rule['type'], targetParticipantId: string) => {
    const result = addRuleToList(localRules, type, targetParticipantId);
    if (result.feedback) {
      setRuleFeedback(result.feedback);
      return;
    }

    if (!result.added) {
      return;
    }

    setLocalRules(result.rules);
    setSelectedTargetId(null);
    setRuleFeedback(null);
  };

  const addSelectedRule = (type: Rule['type']) => {
    if (selectedTargetId) {
      addRule(type, selectedTargetId);
    }
  };

  const handleDrop = (type: Rule['type'], event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setActiveDropZone(null);
    addRule(type, event.dataTransfer.getData('text/plain'));
  };

  const removeRule = (index: number) => {
    setLocalRules(localRules.filter((_, i) => i !== index));
  };

  const handleSave = () => {
    onChangeParticipants(produce(participants, draft => {
      draft[participantId].rules = localRules;
      draft[participantId].hint = localHint || undefined;
    }));
    onClose();
  };

  if (!isOpen)
      return null;

  const renderDropZone = (type: Rule['type']) => {
    const isMust = type === 'must';
    const rules = localRules
      .map((rule, index) => ({ rule, index }))
      .filter(({ rule }) => rule.type === type);
    const isDisabled = isMust ? hasMustNotRule : hasMustRule;
    const Icon = isMust ? Link : LinkBreak;

    return (
      <div
        onDragOver={event => {
          event.preventDefault();
          setActiveDropZone(type);
        }}
        onDragLeave={() => setActiveDropZone(null)}
        onDrop={event => handleDrop(type, event)}
        className={`min-h-28 rounded-lg border-2 border-dashed p-3 transition-colors ${
          activeDropZone === type
            ? isMust ? 'border-blue-500 bg-blue-50' : 'border-red-500 bg-red-50'
            : 'border-gray-300 bg-gray-50'
        } ${isDisabled ? 'opacity-50' : ''}`}
      >
        <div className="mb-2 flex items-center gap-2 font-semibold text-gray-700">
          <Icon size={18} />
          {t(isMust ? 'rules.mustBePairedWith' : 'rules.mustNotBePairedWith')}
        </div>

        {rules.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {rules.map(({ rule, index }) => (
              <span key={`${rule.targetParticipantId}-${index}`} className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-sm shadow-sm">
                {participants[rule.targetParticipantId]?.name || t('rules.selectParticipant')}
                <button
                  type="button"
                  onClick={() => removeRule(index)}
                  className="rounded-full p-1 text-gray-500 hover:bg-gray-100 hover:text-red-600"
                  aria-label={t('rules.removeRule')}
                >
                  <X size={14} weight="bold" />
                </button>
              </span>
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-500">{t('rules.dropPrompt')}</p>
        )}

        {selectedTargetId && (
          <button
            type="button"
            onClick={() => addSelectedRule(type)}
            disabled={isDisabled}
            className={`mt-3 rounded px-3 py-1.5 text-sm text-white disabled:cursor-not-allowed disabled:bg-gray-400 ${
              isMust ? 'bg-blue-600 hover:bg-blue-700' : 'bg-red-600 hover:bg-red-700'
            }`}
          >
            {t(isMust ? 'rules.addSelectedMust' : 'rules.addSelectedMustNot', {
              name: participants[selectedTargetId]?.name || '',
            })}
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black bg-opacity-50 p-4">
      <div className="my-auto w-full max-w-2xl rounded-lg bg-white p-6">
        <h2 className="mb-4 text-xl font-bold">
          {t('rules.title', { name: participant.name })}
        </h2>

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

        <p className="mb-3 text-sm text-gray-600">{t('rules.dragHelp')}</p>
        <div className="mb-6 space-y-3">
          {renderDropZone('must')}
          {renderDropZone('mustNot')}
          {ruleFeedback && (
            <p role="alert" className="rounded bg-amber-50 p-2 text-sm text-amber-800">
              {t(ruleFeedback)}
            </p>
          )}
        </div>

        <div className="mb-6">
          <h3 className="mb-2 text-sm font-semibold text-gray-700">{t('rules.availableParticipants')}</h3>
          {availableParticipants.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {availableParticipants.map(candidate => (
                <button
                  key={candidate.id}
                  type="button"
                  draggable
                  onDragStart={event => {
                    event.dataTransfer.setData('text/plain', candidate.id);
                    event.dataTransfer.effectAllowed = 'copy';
                  }}
                  onClick={() => {
                    setSelectedTargetId(selectedTargetId === candidate.id ? null : candidate.id);
                    setRuleFeedback(null);
                  }}
                  aria-pressed={selectedTargetId === candidate.id}
                  className={`cursor-grab rounded-full border px-3 py-1.5 text-sm active:cursor-grabbing ${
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
