import type { EventTheme } from '../types';
import { SecretGiftCardDecoration } from './secretGift';
import type { EventThemeDefinition } from './types';
import { SecretSantaCardDecoration } from './secretSanta';

export const EVENT_THEMES = {
  'secret-santa': {
    translationKey: 'secretSanta',
    pageClassName: 'app-theme-secret-santa',
    CardDecoration: SecretSantaCardDecoration,
  },
  'secret-gift': {
    translationKey: 'secretGift',
    pageClassName: 'app-theme-secret-gift',
    CardDecoration: SecretGiftCardDecoration,
  },
} satisfies Record<EventTheme, EventThemeDefinition>;

export const EVENT_THEME_IDS = Object.keys(EVENT_THEMES) as EventTheme[];
