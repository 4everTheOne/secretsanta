import type { EventTheme } from '../types';
import { EVENT_THEMES } from '../themes';

interface PostCardProps {
  children: React.ReactNode;
  className?: string;
  theme?: EventTheme;
}

export function PostCard({ children, className = "", theme = 'secret-santa' }: PostCardProps) {
  const CardDecoration = EVENT_THEMES[theme].CardDecoration;

  return (
    <div className={`shadow-md relative z-10 transform rotate-2 transition-transform duration-300 p-3 bg-postcard rounded-lg ${className}`}>
      <div className="relative p-8 bg-white">
        <CardDecoration position="top-left" />

        {children}

        <CardDecoration position="bottom-right" />
      </div>
    </div>
  );
}
