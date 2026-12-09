import { en } from '../i18n/en';
import { es } from '../i18n/es';
import { fr } from '../i18n/fr';
import { pt } from '../i18n/pt';
import { SUPPORTED_LANGUAGES, type SupportedLanguage } from '../i18n/config';
import type { EventTheme, ShareMessageTemplates } from '../types';
import { EVENT_THEMES } from '../themes';

export function getDefaultShareMessageTemplates(theme: EventTheme): ShareMessageTemplates {
  const translationKey = EVENT_THEMES[theme].translationKey;

  return {
    en: en.themes[translationKey].shareMessageTemplate,
    pt: pt.themes[translationKey].shareMessageTemplate,
    es: es.themes[translationKey].shareMessageTemplate,
    fr: fr.themes[translationKey].shareMessageTemplate,
  };
}

export function updateDefaultShareMessageTemplates(
  templates: ShareMessageTemplates,
  previousTheme: EventTheme,
  nextTheme: EventTheme
): ShareMessageTemplates {
  const previousDefaults = getDefaultShareMessageTemplates(previousTheme);
  const nextDefaults = getDefaultShareMessageTemplates(nextTheme);

  return {
    en: templates.en === previousDefaults.en ? nextDefaults.en : templates.en,
    pt: templates.pt === previousDefaults.pt ? nextDefaults.pt : templates.pt,
    es: templates.es === previousDefaults.es ? nextDefaults.es : templates.es,
    fr: templates.fr === previousDefaults.fr ? nextDefaults.fr : templates.fr,
  };
}

export const DEFAULT_SHARE_MESSAGE_TEMPLATES = getDefaultShareMessageTemplates('secret-santa');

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
