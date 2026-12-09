import type { SupportedLanguage } from './i18n/config';

export interface Rule {
  type: 'must' | 'mustNot';
  targetParticipantId: string;
}

export interface ParticipantGroup {
  id: string;
  name: string;
}

export interface GroupRestriction {
  giverGroupId: string;
  receiverGroupId: string;
}

export type ConfigurationStep = 'participants' | 'groups' | 'rules' | 'settings' | 'review' | 'share';

export type EventTheme = 'secret-santa' | 'secret-gift';

export const isEventTheme = (value: unknown): value is EventTheme =>
  value === 'secret-santa' || value === 'secret-gift';

export type ShareMessageTemplates = Record<SupportedLanguage, string>;

export interface Participant {
  id: string;
  name: string;
  hint?: string;
  groupIds?: string[];
  rules: Rule[];
}

export type Participants = Record<string, Participant>;

// New type for encrypted data
export interface ReceiverData {
  name: string;
  hint?: string;
}
