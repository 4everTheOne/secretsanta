import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { SUPPORTED_LANGUAGES } from '../i18n/config';
import { ShareMessageTemplates } from '../types';
import {
  getShareMessageLanguage,
  renderShareMessage,
} from '../utils/shareMessages';

const editorExtensions = [StarterKit];

interface SettingsProps {
  instructions: string;
  onChangeInstructions: (instructions: string) => void;
  shareMessageTemplates: ShareMessageTemplates;
  onChangeShareMessageTemplates: (templates: ShareMessageTemplates) => void;
}

export function Settings({
  instructions,
  onChangeInstructions,
  shareMessageTemplates,
  onChangeShareMessageTemplates,
}: SettingsProps) {
  const { t, i18n } = useTranslation();
  const [selectedShareLanguage, setSelectedShareLanguage] = useState(() =>
    getShareMessageLanguage(i18n.resolvedLanguage ?? i18n.language)
  );
  const editor = useEditor({
    extensions: editorExtensions,
    content: instructions,
    editorProps: {
      attributes: {
        class: 'min-h-32 p-3 outline-none [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-bold [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mb-2 [&_p:last-child]:mb-0 [&_ul]:list-disc [&_ul]:pl-5',
      },
    },
    onUpdate: ({ editor }) => onChangeInstructions(editor.isEmpty ? '' : editor.getHTML()),
  });

  const toolbarButtonClass = (active: boolean) =>
    `rounded border px-2 py-1 text-sm ${
      active
        ? 'border-blue-600 bg-blue-50 text-blue-900'
        : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-100'
    }`;
  const sampleMessage = renderShareMessage(shareMessageTemplates[selectedShareLanguage], {
    participant: 'Alex',
    recipient: 'Sam',
    link: 'https://example.com/assignment',
  });

  return (
    <div className="space-y-4">
      <div className="p-4 bg-gray-50 rounded-lg">
        <div className="mb-2">
          <h4 className="block text-sm font-medium text-gray-700">
            {t('settings.instructions')}
          </h4>
          <p className="mt-1 text-xs text-gray-500">
            {t('settings.instructionsHelp')}
          </p>
        </div>
        <div className="overflow-hidden rounded border bg-white">
          <div className="flex flex-wrap gap-2 border-b bg-gray-50 p-2" role="toolbar" aria-label={t('settings.formattingToolbar')}>
            <button
              type="button"
              title={t('settings.formatBold')}
              aria-label={t('settings.formatBold')}
              aria-pressed={editor?.isActive('bold') ?? false}
              disabled={!editor}
              onClick={() => editor?.chain().focus().toggleBold().run()}
              className={toolbarButtonClass(editor?.isActive('bold') ?? false)}
            >
              <span className="font-bold">B</span>
            </button>
            <button
              type="button"
              title={t('settings.formatItalic')}
              aria-label={t('settings.formatItalic')}
              aria-pressed={editor?.isActive('italic') ?? false}
              disabled={!editor}
              onClick={() => editor?.chain().focus().toggleItalic().run()}
              className={toolbarButtonClass(editor?.isActive('italic') ?? false)}
            >
              <span className="italic">I</span>
            </button>
            <button
              type="button"
              title={t('settings.formatHeading')}
              aria-label={t('settings.formatHeading')}
              aria-pressed={editor?.isActive('heading', { level: 2 }) ?? false}
              disabled={!editor}
              onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
              className={toolbarButtonClass(editor?.isActive('heading', { level: 2 }) ?? false)}
            >
              H2
            </button>
            <button
              type="button"
              title={t('settings.formatBulletedList')}
              aria-label={t('settings.formatBulletedList')}
              aria-pressed={editor?.isActive('bulletList') ?? false}
              disabled={!editor}
              onClick={() => editor?.chain().focus().toggleBulletList().run()}
              className={toolbarButtonClass(editor?.isActive('bulletList') ?? false)}
            >
              {t('settings.formatBulletedList')}
            </button>
            <button
              type="button"
              title={t('settings.formatNumberedList')}
              aria-label={t('settings.formatNumberedList')}
              aria-pressed={editor?.isActive('orderedList') ?? false}
              disabled={!editor}
              onClick={() => editor?.chain().focus().toggleOrderedList().run()}
              className={toolbarButtonClass(editor?.isActive('orderedList') ?? false)}
            >
              {t('settings.formatNumberedList')}
            </button>
          </div>
          <EditorContent editor={editor} />
        </div>
        <div className="mt-3 text-xs text-gray-600">
          <p className="mb-1 font-medium">{t('settings.variablesAvailable')}</p>
          <ul className="space-y-1">
            <li>
              <code className="rounded bg-white px-1 py-0.5">{'{{participant}}'}</code>
              {' — '}{t('settings.variableParticipant')}
            </li>
            <li>
              <code className="rounded bg-white px-1 py-0.5">{'{{recipient}}'}</code>
              {' — '}{t('settings.variableRecipient')}
            </li>
            <li>
              <code className="rounded bg-white px-1 py-0.5">{'{{giftHint}}'}</code>
              {' — '}{t('settings.variableGiftHint')}
            </li>
          </ul>
        </div>
      </div>
      <div className="space-y-3 rounded-lg bg-gray-50 p-4">
        <div>
          <h4 className="text-sm font-medium text-gray-700">
            {t('settings.shareMessageTitle')}
          </h4>
          <p className="mt-1 text-xs text-gray-500">
            {t('settings.shareMessageHelp')}
          </p>
        </div>
        <div className="space-y-2">
          <label htmlFor="share-message-language" className="block text-sm font-medium text-gray-700">
            {t('settings.shareMessageLanguage')}
          </label>
          <select
            id="share-message-language"
            value={selectedShareLanguage}
            onChange={event => setSelectedShareLanguage(getShareMessageLanguage(event.target.value))}
            className="rounded border border-gray-300 bg-white p-2 text-sm"
          >
            {SUPPORTED_LANGUAGES.map(language => (
              <option key={language} value={language}>
                {t('language.name', { lng: language })}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="share-message-template" className="mb-1 block text-sm font-medium text-gray-700">
            {t('settings.shareMessageTemplate')}
          </label>
          <textarea
            id="share-message-template"
            rows={4}
            value={shareMessageTemplates[selectedShareLanguage]}
            onChange={event => onChangeShareMessageTemplates({
              ...shareMessageTemplates,
              [selectedShareLanguage]: event.target.value,
            })}
            className="w-full rounded border border-gray-300 bg-white p-3 font-mono text-sm"
          />
          <p className="mt-1 text-xs text-gray-500">
            {t('settings.shareMessageTemplateHelp')}
          </p>
        </div>
        <div className="text-xs text-gray-600">
          <p className="mb-1 font-medium">{t('settings.availableShareVariables')}</p>
          <ul className="space-y-1">
            <li><code>{'{{participant}}'}</code> — {t('settings.shareVariableParticipant')}</li>
            <li><code>{'{{recipient}}'}</code> — {t('settings.shareVariableRecipient')}</li>
            <li><code>{'{{link}}'}</code> — {t('settings.shareVariableLink')}</li>
          </ul>
        </div>
        <div className="rounded border bg-white p-3">
          <p className="mb-1 text-xs font-medium text-gray-500">
            {t('settings.shareMessagePreview')}
          </p>
          <p className="whitespace-pre-wrap break-words text-sm text-gray-700">
            {sampleMessage}
          </p>
        </div>
      </div>
    </div>
  );
} 