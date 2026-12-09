import { useEffect, useId, useRef, useState } from "react";
import {
  CaretDown,
  Check,
  ChatText,
  DownloadSimple,
  Link,
  TelegramLogo,
  WhatsappLogo,
} from "@phosphor-icons/react";
import { useTranslation } from "react-i18next";
import { CopyButton } from "./CopyButton";
import { LanguageMenu } from "./LanguageMenu";
import {
  createTelegramShareLink,
  createWhatsAppShareLink,
  generateAssignmentLink,
  generateCSV,
  generateTSV,
} from "../utils/links";
import { EventTheme, GroupRestriction, Participant, ShareMessageTemplates } from "../types";
import { GeneratedPairs, generateGenerationHash } from "../utils/generatePairs";
import {
  getShareMessageLanguage,
  renderShareMessage,
} from "../utils/shareMessages";

interface SecretSantaLinksProps {
  assignments: GeneratedPairs;
  instructions?: string;
  theme: EventTheme;
  participants: Record<string, Participant>;
  groupRestrictions: GroupRestriction[];
  shareMessageTemplates: ShareMessageTemplates;
  onGeneratePairs: () => void;
}

interface AssignmentLinkActionsProps {
  giver: string;
  receiver: string;
  hint?: string;
  instructions?: string;
  theme: EventTheme;
  shareMessageTemplates: ShareMessageTemplates;
}

type ExportFormat = 'csv' | 'tsv';

function AssignmentLinkActions({
  giver,
  receiver,
  hint,
  instructions,
  theme,
  shareMessageTemplates,
}: AssignmentLinkActionsProps) {
  const { t, i18n } = useTranslation();
  const [shareLanguage, setShareLanguage] = useState(() =>
    getShareMessageLanguage(i18n.resolvedLanguage ?? i18n.language)
  );
  const [assignmentLink, setAssignmentLink] = useState<string>();
  const [linkError, setLinkError] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    setAssignmentLink(undefined);
    setLinkError(false);

    generateAssignmentLink(giver, receiver, hint, instructions, theme)
      .then(link => {
        if (isCurrent) {
          setAssignmentLink(link);
        }
      })
      .catch(error => {
        console.error('Failed to prepare WhatsApp assignment link:', error);
        if (isCurrent) {
          setLinkError(true);
        }
      });

    return () => {
      isCurrent = false;
    };
  }, [giver, receiver, hint, instructions, theme]);

  const getAssignmentLink = () =>
    assignmentLink
      ? Promise.resolve(assignmentLink)
      : generateAssignmentLink(giver, receiver, hint, instructions, theme);
  const buildShareMessage = (link: string) => renderShareMessage(
    shareMessageTemplates[shareLanguage],
    { participant: giver, recipient: receiver, link }
  );
  const getShareMessage = async () => buildShareMessage(await getAssignmentLink());
  const shareMessage = assignmentLink ? buildShareMessage(assignmentLink) : '';
  const socialShareText = renderShareMessage(
    shareMessageTemplates[shareLanguage],
    { participant: giver, recipient: receiver, link: '' }
  ).trim();

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
      <div className="flex min-w-0 items-center gap-2">
        <span className="font-medium">{giver}:</span>
        <LanguageMenu
          selectedLanguage={shareLanguage}
          onSelectLanguage={language => setShareLanguage(getShareMessageLanguage(language))}
        />
      </div>
      <div className="ml-auto flex max-w-full flex-wrap items-center justify-end gap-2">
        <span className="hidden text-xs font-medium text-gray-500 sm:inline">
          {t('links.shareOptions')}
        </span>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <CopyButton
            textToCopy={getAssignmentLink}
            label={t('links.copySecretLink')}
            icon={<Link size={20} weight="bold" />}
            className="inline-flex h-10 w-10 items-center justify-center rounded bg-blue-500 p-2 text-white hover:bg-blue-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          />
          <CopyButton
            textToCopy={getShareMessage}
            label={t('links.copyShareMessage')}
            icon={<ChatText size={20} weight="bold" />}
            className="inline-flex h-10 w-10 items-center justify-center rounded bg-slate-600 p-2 text-white hover:bg-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-700"
          />
          <a
            href={assignmentLink ? createWhatsAppShareLink(shareMessage) : undefined}
            target="_blank"
            rel="noopener noreferrer"
            aria-disabled={!assignmentLink}
            title={t('links.whatsappShare')}
            aria-label={t('links.whatsappShare')}
            tabIndex={assignmentLink ? undefined : -1}
            className={`inline-flex h-10 w-10 items-center justify-center rounded bg-green-600 p-2 text-white hover:bg-green-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-700 ${
              assignmentLink ? 'cursor-pointer' : 'cursor-not-allowed opacity-50'
            }`}
          >
            <WhatsappLogo size={20} weight="fill" aria-hidden="true" />
          </a>
          <a
            href={assignmentLink ? createTelegramShareLink(assignmentLink, socialShareText) : undefined}
            target="_blank"
            rel="noopener noreferrer"
            aria-disabled={!assignmentLink}
            title={t('links.telegramShare')}
            aria-label={t('links.telegramShare')}
            tabIndex={assignmentLink ? undefined : -1}
            className={`inline-flex h-10 w-10 items-center justify-center rounded bg-sky-500 p-2 text-white hover:bg-sky-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 ${
              assignmentLink ? 'cursor-pointer' : 'cursor-not-allowed opacity-50'
            }`}
          >
            <TelegramLogo size={20} weight="fill" aria-hidden="true" />
          </a>
        </div>
      </div>
      {linkError && (
        <p role="alert" className="basis-full text-right text-sm text-red-600">
          {t('links.shareLinkError')}
        </p>
      )}
    </div>
  );
}

export function SecretSantaLinks({
  assignments,
  instructions,
  theme,
  participants,
  groupRestrictions,
  shareMessageTemplates,
  onGeneratePairs,
}: SecretSantaLinksProps) {
  const { t } = useTranslation();
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const [exportFormat, setExportFormat] = useState<ExportFormat>('csv');
  const [exportError, setExportError] = useState(false);
  const exportMenuId = useId();
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const exportTriggerRef = useRef<HTMLButtonElement>(null);

  const currentHash = generateGenerationHash(participants, groupRestrictions);
  const hasChanged = currentHash !== assignments.hash;

  const adjustedPairings = assignments.pairings.map(({giver, receiver}) => ({
    giverId: giver.id,
    giver: participants[giver.id]?.name ?? giver.name,
    receiver: participants[receiver.id]?.name ?? receiver.name,
    hint: participants[receiver.id]?.hint,
  }));

  adjustedPairings.sort((a, b) => {
    return a.giver.localeCompare(b.giver);
  });

  useEffect(() => {
    if (!isExportMenuOpen) {
      return;
    }

    const handlePointerDown = (event: PointerEvent) => {
      if (!exportMenuRef.current?.contains(event.target as Node)) {
        setIsExportMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsExportMenuOpen(false);
        exportTriggerRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isExportMenuOpen]);

  const handleExport = async (format: ExportFormat) => {
    setExportError(false);

    try {
      const resolvedPairings = await Promise.all(
        adjustedPairings.map(async ({giver, receiver, hint}): Promise<[string, string, string]> => {
          const secretUrl = await generateAssignmentLink(giver, receiver, hint, instructions, theme);
          return [giver, receiver, secretUrl];
        })
      );
      const content = format === 'csv'
        ? generateCSV(resolvedPairings)
        : generateTSV(resolvedPairings);
      const mimeType = format === 'csv'
        ? 'text/csv;charset=utf-8'
        : 'text/tab-separated-values;charset=utf-8';
      const blob = new Blob([content], { type: mimeType });
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement('a');

      anchor.href = url;
      anchor.download = `secret-santa-assignments.${format}`;
      anchor.click();

      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error(`Failed to export assignments as ${format.toUpperCase()}:`, error);
      setExportError(true);
    } finally {
      setIsExportMenuOpen(false);
    }
  };

  return <>
    {hasChanged && (
      <div className="mb-2 p-3 bg-yellow-100 border border-yellow-400 text-yellow-800 rounded">
        <p className="text-sm">
          {t('links.warningParticipantsChanged')}
        </p>
        <button
          className="mt-2 w-full px-2 py-1 bg-yellow-700/40 rounded hover:bg-yellow-700/50 text-center text-white text-xs"
          onClick={onGeneratePairs}
        >
          {t('links.resetAssignments')}
        </button>
      </div>
    )}
    <div className="p-4 bg-gray-50 rounded-lg">
      <div className="flex space-x-4 items-center mb-4">
        <p className="text-gray-600 text-balance">
          {t('links.shareInstructions')}
        </p>
      </div>
      <div className="divide-y divide-gray-200">
        {adjustedPairings.map(({giverId, giver, receiver, hint}) => (
          <AssignmentLinkActions
            key={giverId}
            giver={giver}
            receiver={receiver}
            hint={hint}
            instructions={instructions}
            theme={theme}
            shareMessageTemplates={shareMessageTemplates}
          />
        ))}
      </div>
      {exportError && (
        <p role="alert" className="mt-3 text-right text-sm text-red-600">
          {t('links.exportError')}
        </p>
      )}
      <div className="mt-4 flex justify-end">
        <div ref={exportMenuRef} className="relative">
          <div className="flex">
            <button
              type="button"
              title={t(exportFormat === 'csv' ? 'links.exportCSV' : 'links.exportTSV')}
              aria-label={t(exportFormat === 'csv' ? 'links.exportCSV' : 'links.exportTSV')}
              onClick={() => void handleExport(exportFormat)}
              className="flex cursor-pointer items-center justify-center gap-2 rounded-l bg-green-500 px-3 py-2 text-white hover:bg-green-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-700"
            >
              <DownloadSimple size={20} weight="bold" aria-hidden="true" />
              {t(exportFormat === 'csv' ? 'links.exportCSV' : 'links.exportTSV')}
            </button>
            <button
              ref={exportTriggerRef}
              type="button"
              aria-haspopup="menu"
              aria-expanded={isExportMenuOpen}
              aria-controls={exportMenuId}
              title={t('links.exportOptions')}
              aria-label={t('links.exportOptions')}
              onClick={() => setIsExportMenuOpen(open => !open)}
              className="flex cursor-pointer items-center justify-center rounded-r border-l border-green-700 bg-green-500 px-2 py-2 text-white hover:bg-green-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-700"
            >
              <CaretDown size={16} weight="bold" aria-hidden="true" />
            </button>
          </div>
          {isExportMenuOpen && (
            <div
              id={exportMenuId}
              role="menu"
              className="absolute bottom-full right-0 z-20 mb-1 flex min-w-full flex-col rounded-lg bg-white p-1 shadow-lg"
            >
              <button
                type="button"
                role="menuitemradio"
                aria-checked={exportFormat === 'csv'}
                onClick={() => {
                  setExportFormat('csv');
                  setIsExportMenuOpen(false);
                }}
                className="flex cursor-pointer items-center gap-2 rounded px-3 py-2 text-left text-sm whitespace-nowrap hover:bg-gray-100"
              >
                {exportFormat === 'csv' && <Check size={16} weight="bold" aria-hidden="true" />}
                {t('links.exportCSV')}
              </button>
              <button
                type="button"
                role="menuitemradio"
                aria-checked={exportFormat === 'tsv'}
                onClick={() => {
                  setExportFormat('tsv');
                  setIsExportMenuOpen(false);
                }}
                className="flex cursor-pointer items-center gap-2 rounded px-3 py-2 text-left text-sm whitespace-nowrap hover:bg-gray-100"
              >
                {exportFormat === 'tsv' && <Check size={16} weight="bold" aria-hidden="true" />}
                {t('links.exportTSV')}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  </>;
}