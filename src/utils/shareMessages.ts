import { en } from '../i18n/en';
import { es } from '../i18n/es';
import { fr } from '../i18n/fr';
import { pt } from '../i18n/pt';
import { SUPPORTED_LANGUAGES, type SupportedLanguage } from '../i18n/config';
import type { ShareMessageTemplates } from '../types';

export const DEFAULT_SHARE_MESSAGE_TEMPLATES: ShareMessageTemplates = {
  en: en.links.defaultShareMessageTemplate,
  pt: pt.links.defaultShareMessageTemplate,
  es: es.links.defaultShareMessageTemplate,
  fr: fr.links.defaultShareMessageTemplate,
};

export interface ShareMessageVariables {
  participant: string;
  recipient: string;
  link: string;
}

function isTemplateRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function getShareMessageLanguage(language: string): SupportedLanguage {
  const baseLanguage = language.toLowerCase().split('-')[0];
  return SUPPORTED_LANGUAGES.find(code => code === baseLanguage) ?? 'en';
}

export function migrateShareMessageTemplates(value: unknown): ShareMessageTemplates {
  const storedTemplates = isTemplateRecord(value)
    ? value
    : {};
  const getTemplate = (language: SupportedLanguage) => {
    const template = storedTemplates[language];
    return typeof template === 'string'
      ? template
      : DEFAULT_SHARE_MESSAGE_TEMPLATES[language];
  };

  return {
    en: getTemplate('en'),
    pt: getTemplate('pt'),
    es: getTemplate('es'),
    fr: getTemplate('fr'),
  };
}

export function renderShareMessage(
  template: string,
  variables: ShareMessageVariables
): string {
  return template.replace(
    /\{\{\s*(participant|recipient|link)\s*\}\}/g,
    (_placeholder, key: keyof ShareMessageVariables) => variables[key]
  );
}
