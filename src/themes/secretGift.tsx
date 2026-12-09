import './secretGift.css';
import { Gift, Sparkle } from '@phosphor-icons/react';
import type { CardDecorationPosition } from './types';

export function SecretGiftCardDecoration({ position }: { position: CardDecorationPosition }) {
  const isSparkle = position === 'top-left';
  const Icon = isSparkle ? Sparkle : Gift;

  return (
    <div
      className={`absolute ${
        isSparkle
          ? '-top-5 -left-5 bg-teal-100 text-teal-700 -rotate-12'
          : '-bottom-5 -right-5 bg-orange-100 text-orange-700 rotate-12'
      } flex h-11 w-11 items-center justify-center rounded-full`}
    >
      <Icon size={24} weight="fill" aria-hidden="true" />
    </div>
  );
}
