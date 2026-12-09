import { useEffect, useId, useRef, useState } from 'react';
import { Check, PaintBrush } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import type { EventTheme } from '../types';
import { EVENT_THEMES, EVENT_THEME_IDS } from '../themes';

interface ThemeMenuProps {
  theme: EventTheme;
  onChangeTheme: (theme: EventTheme) => void;
}

export function ThemeMenu({ theme, onChangeTheme }: ThemeMenuProps) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const themeDefinition = EVENT_THEMES[theme];

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handlePointerDown = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div ref={menuRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-label={t('themeSelector.label')}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={menuId}
        className="flex cursor-pointer items-center rounded bg-white/60 px-2 py-1 shadow transition-colors hover:bg-white"
        onClick={() => setIsOpen(open => !open)}
      >
        <PaintBrush className="mr-2" size={16} weight="bold" aria-hidden="true" />
        <span>{t(`themes.${themeDefinition.translationKey}.name`)}</span>
      </button>

      {isOpen && (
        <div
          id={menuId}
          role="menu"
          className="absolute left-0 z-20 mt-1 flex min-w-full flex-col space-y-1 rounded-lg bg-white/95 p-1 shadow-lg"
        >
          {EVENT_THEME_IDS.map(option => {
            const optionDefinition = EVENT_THEMES[option];
            const isActive = option === theme;

            return (
              <button
                key={option}
                type="button"
                role="menuitemradio"
                aria-checked={isActive}
                className={`flex items-center rounded px-2 py-1 text-left whitespace-nowrap transition-colors ${
                  isActive ? 'bg-teal-50 text-teal-800 ring-1 ring-teal-200' : 'hover:bg-gray-100'
                }`}
                onClick={() => {
                  onChangeTheme(option);
                  setIsOpen(false);
                }}
              >
                <span className="mr-2 flex w-4 justify-center">
                  {isActive && <Check size={14} weight="bold" aria-hidden="true" />}
                </span>
                {t(`themes.${optionDefinition.translationKey}.name`)}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
