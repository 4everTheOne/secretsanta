import type { ComponentType } from 'react';

export type ThemeTranslationKey = 'secretSanta' | 'secretGift';
export type CardDecorationPosition = 'top-left' | 'bottom-right';

export interface EventThemeDefinition {
  translationKey: ThemeTranslationKey;
  pageClassName: string;
  CardDecoration: ComponentType<{ position: CardDecorationPosition }>;
}
