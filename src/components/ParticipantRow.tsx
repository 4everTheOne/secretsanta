import { Gear, X } from "@phosphor-icons/react";
import { Participant, ParticipantGroup } from '../types';
import { useTranslation } from 'react-i18next';

interface ParticipantRowProps {
  participant: Participant;
  groups: ParticipantGroup[];
  showGroups: boolean;
  showRules: boolean;
  participantIndex: number;
  isLast: boolean;
  onNameChange: (name: string) => void;
  onOpenRules: () => void;
  onRemove: () => void;
  onToggleGroup: (groupId: string, isSelected: boolean) => void;
}

export function ParticipantRow({
  participant,
  groups,
  showGroups,
  showRules,
  participantIndex,
  isLast,
  onNameChange,
  onOpenRules,
  onRemove,
  onToggleGroup,
}: ParticipantRowProps) {
  const { t } = useTranslation();

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <input
          type="text"
          value={participant.name}
          onChange={(e) => onNameChange(e.target.value)}
          className="flex-1 min-w-0 p-2 border rounded"
          placeholder={t('participants.enterName')}
          tabIndex={participantIndex + 1}
          autoFocus={isLast && document.activeElement?.tagName !== 'INPUT' && window.innerWidth >= 768}
        />

        {!isLast && (
          <>
            {showRules && (
              <button
                type="button"
                onClick={onOpenRules}
                className={`px-2 sm:px-3 py-2 rounded hover:opacity-80 flex-shrink-0 ${
                  participant.rules.length > 0 || participant.hint
                    ? 'bg-yellow-500 text-white'
                    : 'bg-gray-200 text-gray-600'
                }`}
                title={participant.rules.length > 0
                  ? t('participants.rulesCount', { count: participant.rules.length })
                  : t('participants.editRules')
                }
              >
                <Gear className="h-4" weight="bold" />
              </button>
            )}
            <button
              type="button"
              onClick={onRemove}
              className="px-2 sm:px-3 py-2 bg-red-500 text-white rounded hover:bg-red-600 flex-shrink-0"
              aria-label={t('participants.removeParticipant')}
            >
              <X className="h-4" weight="bold" />
            </button>
          </>
        )}
      </div>

      {showGroups && !isLast && groups.length > 0 && (
        <fieldset className="flex flex-wrap gap-x-3 gap-y-1 pl-1">
          <legend className="sr-only">{t('groups.membershipTitle')}</legend>
          {groups.map(group => (
            <label key={group.id} className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-gray-600">
              <input
                type="checkbox"
                checked={participant.groupIds?.includes(group.id) ?? false}
                onChange={event => onToggleGroup(group.id, event.target.checked)}
                className="h-3.5 w-3.5 accent-blue-600"
              />
              {group.name}
            </label>
          ))}
        </fieldset>
      )}
    </div>
  );
} 