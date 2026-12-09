import { Check, Copy } from "@phosphor-icons/react";
import { t } from "i18next";
import { useState } from "react";

interface CopyButtonProps {
  textToCopy: string | (() => Promise<string>);
  className?: string;
  label?: string;
  icon?: React.ReactNode;
  children?: React.ReactNode;
}

export function CopyButton({
  textToCopy,
  className = "",
  label,
  icon,
  children,
}: CopyButtonProps) {
  const [isCopied, setIsCopied] = useState(false);

  const handleCopy = async () => {
    const textPromise = typeof textToCopy === 'function'
      ? textToCopy().then(text => new Blob([text], { type: 'text/plain' }))
      : Promise.resolve(textToCopy);

    const clipboardItem = new ClipboardItem({
      'text/plain': textPromise,
    });

    try {
      await navigator.clipboard.write([clipboardItem]);
    } catch (err) {
      console.error('Failed to copy:', err);
      return;
    }

    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
};

  return (
    <button
      onClick={handleCopy}
      className={`${className} relative cursor-pointer`}
      title={label ? (isCopied ? t('links.linkCopied') : label) : undefined}
      aria-label={label ? (isCopied ? t('links.linkCopied') : label) : undefined}
    >
      <span className={`
        absolute inset-0 flex items-center justify-center gap-2
        transition-all duration-300 
        ${isCopied ? 'opacity-100 transform translate-y-0' : 'opacity-0 transform -translate-y-2'}
      `}>
        <Check size={20} weight="bold" />
        <span className="sr-only">{t('links.linkCopied')}</span>
      </span>
      
      <span className={`
        flex items-center justify-center gap-2
        transition-all duration-300
        ${isCopied ? 'opacity-0 transform translate-y-2' : 'opacity-100 transform translate-y-0'}
      `}>
        {icon ?? <Copy size={20} weight="bold" />}
        {children}
      </span>
    </button>
  );
} 