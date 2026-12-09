import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Plus, X } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { GroupRestriction, Participant, ParticipantGroup } from '../types';
import {
  removeGroupFromConfiguration,
  getGroupPairingCombinationCounts,
  setGroupPairAllowed as updateGroupPairAllowed,
  validateGroupName,
} from '../utils/groups';

interface GroupsModalProps {
  isOpen: boolean;
  onClose: () => void;
  groups: ParticipantGroup[];
  onChangeGroups: (groups: ParticipantGroup[]) => void;
  groupRestrictions: GroupRestriction[];
  onChangeGroupRestrictions: (restrictions: GroupRestriction[]) => void;
  participants: Record<string, Participant>;
  onChangeParticipants: (participants: Record<string, Participant>) => void;
}

export function GroupsModal({
  isOpen,
  onClose,
  groups,
  onChangeGroups,
  groupRestrictions,
  onChangeGroupRestrictions,
  participants,
  onChangeParticipants,
}: GroupsModalProps) {
  const { t } = useTranslation();
  const [newGroupName, setNewGroupName] = useState('');
  const [error, setError] = useState<'groups.nameRequired' | 'groups.nameExists' | null>(null);

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      return () => document.removeEventListener('keydown', handleEscape);
    }
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const groupPairingCombinationCounts = getGroupPairingCombinationCounts(groups, groupRestrictions);

  const addGroup = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = newGroupName.trim();

    const validationError = validateGroupName(name, groups);
    if (validationError) {
      setError(validationError);
      return;
    }

    onChangeGroups([...groups, { id: crypto.randomUUID(), name }]);
    setNewGroupName('');
    setError(null);
  };

  const removeGroup = (groupId: string) => {
    const next = removeGroupFromConfiguration(groupId, groups, groupRestrictions, participants);
    onChangeGroups(next.groups);
    onChangeGroupRestrictions(next.restrictions);
    onChangeParticipants(next.participants);
  };

  const setGroupPairAllowed = (giverGroupId: string, receiverGroupId: string, allowed: boolean) => {
    onChangeGroupRestrictions(updateGroupPairAllowed(
      groupRestrictions,
      giverGroupId,
      receiverGroupId,
      allowed
    ));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black bg-opacity-50 p-4">
      <div className="my-auto max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-lg bg-white p-6">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold">{t('groups.title')}</h2>
            <p className="mt-1 text-sm text-gray-600">{t('groups.description')}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-gray-500 hover:bg-gray-100"
            aria-label={t('groups.close')}
          >
            <X size={20} weight="bold" />
          </button>
        </div>

        <form onSubmit={addGroup} className="mb-6 flex flex-wrap gap-2">
          <input
            value={newGroupName}
            onChange={event => {
              setNewGroupName(event.target.value);
              setError(null);
            }}
            placeholder={t('groups.namePlaceholder')}
            aria-label={t('groups.namePlaceholder')}
            className="min-w-0 flex-1 rounded border p-2"
          />
          <button
            type="submit"
            className="flex items-center justify-center gap-2 rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
          >
            <Plus size={18} weight="bold" />
            {t('groups.addGroup')}
          </button>
          {error && <p role="alert" className="w-full text-sm text-red-600">{t(error)}</p>}
        </form>

        {groups.length > 0 ? (
          <>
            <div className="mb-6 flex flex-wrap gap-2">
              {groups.map(group => (
                <span key={group.id} className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-3 py-1 text-sm">
                  {group.name}
                  <button
                    type="button"
                    onClick={() => removeGroup(group.id)}
                    className="rounded-full p-1 text-gray-500 hover:bg-white hover:text-red-600"
                    aria-label={t('groups.removeGroup', { name: group.name })}
                  >
                    <X size={14} weight="bold" />
                  </button>
                </span>
              ))}
            </div>

            <section>
              <h3 className="mb-1 font-semibold">{t('groups.compatibilityTitle')}</h3>
              <p className="mb-3 text-sm text-gray-600">{t('groups.compatibilityHelp')}</p>
              <div className="mb-1 flex flex-wrap items-center justify-between gap-x-4">
                <p
                  aria-live="polite"
                  className="rounded bg-blue-50 px-2 py-1 text-sm font-medium text-blue-900"
                >
                  {t('groups.blockedCombinations', {
                    blocked: groupPairingCombinationCounts.blocked,
                    total: groupPairingCombinationCounts.total,
                  })}
                </p>
                <p className="ml-auto text-right text-xs text-gray-500">{t('groups.receiverGroup')}</p>
              </div>
              <div className="overflow-x-auto rounded border">
                <table className="min-w-full border-collapse text-sm">
                  <thead>
                    <tr>
                      <th className="sticky left-0 bg-gray-100 p-2 text-left font-medium">
                        {t('groups.giverGroup')}
                      </th>
                      {groups.map(group => (
                        <th key={group.id} className="min-w-24 bg-gray-100 p-2 text-center font-medium">
                          {group.name}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {groups.map(giverGroup => (
                      <tr key={giverGroup.id} className="border-t">
                        <th className="sticky left-0 bg-white p-2 text-left font-medium">
                          {giverGroup.name}
                        </th>
                        {groups.map(receiverGroup => {
                          const isAllowed = !groupRestrictions.some(restriction =>
                            restriction.giverGroupId === giverGroup.id &&
                            restriction.receiverGroupId === receiverGroup.id
                          );

                          return (
                            <td key={receiverGroup.id} className="p-2 text-center">
                              <input
                                type="checkbox"
                                checked={isAllowed}
                                onChange={event => setGroupPairAllowed(
                                  giverGroup.id,
                                  receiverGroup.id,
                                  event.target.checked
                                )}
                                aria-label={t('groups.allowPairLabel', {
                                  giver: giverGroup.name,
                                  receiver: receiverGroup.name,
                                })}
                                className="h-4 w-4 accent-green-600"
                              />
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        ) : (
          <p className="rounded bg-gray-50 p-4 text-sm text-gray-600">{t('groups.empty')}</p>
        )}

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded bg-green-500 px-4 py-2 text-white hover:bg-green-600"
          >
            {t('groups.done')}
          </button>
        </div>
      </div>
    </div>
  );
}
