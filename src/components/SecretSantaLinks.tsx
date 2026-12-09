import { useEffect, useState } from "react";
import {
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
} from "../utils/links";
import { GroupRestriction, Participant, ShareMessageTemplates } from "../types";
import { GeneratedPairs, generateGenerationHash } from "../utils/generatePairs";
import {
  getShareMessageLanguage,
  renderShareMessage,
} from "../utils/shareMessages";

interface SecretSantaLinksProps {
  assignments: GeneratedPairs;
  instructions?: string;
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
  shareMessageTemplates: ShareMessageTemplates;
}

function AssignmentLinkActions({
  giver,
  receiver,
  hint,
  instructions,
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

    generateAssignmentLink(giver, receiver, hint, instructions)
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
  }, [giver, receiver, hint, instructions]);

  const getAssignmentLink = () =>
    assignmentLink
      ? Promise.resolve(assignmentLink)
      : generateAssignmentLink(giver, receiver, hint, instructions);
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
  participants,
  groupRestrictions,
  shareMessageTemplates,
  onGeneratePairs,
}: SecretSantaLinksProps) {
  const { t } = useTranslation();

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

  const handleExportCSV = async () => {
    // 1. Map to an array of promises
    const pairingsPromises = adjustedPairings.map(async ({giver, receiver, hint}): Promise<[string, string, string]> => {
      const secretUrl = await generateAssignmentLink(giver, receiver, hint, instructions);
      return [giver, receiver, secretUrl];
    });

    // 2. Wait for all promises to resolve
    const resolvedPairings = await Promise.all(pairingsPromises);

    // 3. Generate and download the CSV as before
    const csvContent = generateCSV(resolvedPairings);
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = 'secret-santa-assignments.csv';
    a.click();

    window.URL.revokeObjectURL(url);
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
        <button
          onClick={handleExportCSV}
          title={t('links.exportCSV')}
          aria-label={t('links.exportCSV')}
          className="p-2 bg-green-500 text-white rounded hover:bg-green-600 flex flex-none items-center justify-center cursor-pointer"
        >
          <DownloadSimple size={20} weight="bold" aria-hidden="true" />
        </button>
      </div>
      <div className="divide-y divide-gray-200">
        {adjustedPairings.map(({giverId, giver, receiver, hint}) => (
          <AssignmentLinkActions
            key={giverId}
            giver={giver}
            receiver={receiver}
            hint={hint}
            instructions={instructions}
            shareMessageTemplates={shareMessageTemplates}
          />
        ))}
      </div>
    </div>
  </>;
}