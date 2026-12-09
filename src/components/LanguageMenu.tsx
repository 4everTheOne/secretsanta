import { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import * as Flags from 'country-flag-icons/react/3x2';
import { SUPPORTED_LANGUAGES } from '../i18n/config';

function Flag({className, code}: {className?: string, code: string}) {
  const upperCode = code.toUpperCase();
  const fixedCode = upperCode === 'EN' ? 'GB' : upperCode;
  const FlagComponent = Flags[fixedCode as keyof typeof Flags];

  return <FlagComponent className={className} />;
}

interface LanguageMenuProps {
  selectedLanguage?: string;
  onSelectLanguage?: (language: string) => void;
}

export function LanguageMenu({
  selectedLanguage,
  onSelectLanguage,
}: LanguageMenuProps) {
  const { i18n, t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const currentLanguage = (selectedLanguage ?? i18n.resolvedLanguage ?? i18n.language).split('-')[0];
  const currentLanguageName = t('language.name', { lng: currentLanguage });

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

  const selectLanguage = (language: string) => {
    if (onSelectLanguage) {
      onSelectLanguage(language);
    } else {
      void i18n.changeLanguage(language);
    }
    setIsOpen(false);
  };

  return (
    <div ref={menuRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={menuId}
        className="flex cursor-pointer items-center rounded bg-white/60 px-2 py-1 shadow transition-colors hover:bg-white"
        onClick={() => setIsOpen((open) => !open)}
      >
        <div className="mr-2 flex w-6 items-center justify-center text-center">
          <Flag className="h-3" code={currentLanguage} />
        </div>
        <div>{currentLanguageName}</div>
      </button>

      {isOpen && (
        <div
          id={menuId}
          role="menu"
          className="absolute left-0 z-20 mt-1 flex min-w-full flex-col space-y-1 rounded-lg bg-white/95 p-1 shadow-lg"
        >
          {SUPPORTED_LANGUAGES.map((language) => {
            const isActive = language === currentLanguage;

            return (
              <button
                key={language}
                type="button"
                role="menuitem"
                aria-current={isActive ? 'true' : undefined}
                className={`flex items-center rounded px-2 py-1 whitespace-nowrap transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-red-50 text-red-700 ring-1 ring-red-200'
                    : 'hover:bg-gray-100'
                }`}
                onClick={() => selectLanguage(language)}
              >
                <div className="flex items-center justify-center w-6 mr-2 text-center">
                  <Flag className="h-3" code={language} />
                </div>
                <div>{t('language.name', {lng: language})}</div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
