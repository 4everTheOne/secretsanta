import './secretSanta.css';
import christmasWreath from '../../static/christmas-wreath.svg';
import giftBox from '../../static/gift-box.svg';
import type { CardDecorationPosition } from './types';

export function SecretSantaCardDecoration({ position }: { position: CardDecorationPosition }) {
  const isWreath = position === 'top-left';

  return (
    <div
      className={`absolute ${
        isWreath
          ? '-top-6 -left-6 bg-[#5CC48A] -rotate-12'
          : '-bottom-6 -right-6 bg-[#EF3D3D] rotate-12'
      } flex h-12 w-12 items-center justify-center rounded-full`}
    >
      <img className="h-full w-full" src={isWreath ? christmasWreath : giftBox} alt="" />
    </div>
  );
}
