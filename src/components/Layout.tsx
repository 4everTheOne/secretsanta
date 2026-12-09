import { Heart } from "@phosphor-icons/react";
import { useTranslation } from "react-i18next";
import { SideMenu } from "./SideMenu";
import type { EventTheme } from "../types";
import { EVENT_THEMES } from "../themes";

export type LayoutProps = {
  menuItems: React.ReactNode[];
  children: React.ReactNode;
  stacked?: boolean;
  theme?: EventTheme;
  onChangeTheme?: (theme: EventTheme) => void;
};

export function Layout({
  menuItems,
  children,
  stacked = false,
  theme = 'secret-santa',
  onChangeTheme,
}: LayoutProps) {
  const { t } = useTranslation();

  return (
    <div className={`app-theme ${EVENT_THEMES[theme].pageClassName} min-h-screen flex justify-center p-4 ${stacked ? 'items-start' : 'lg:items-center lg:overflow-hidden'}`}>
      <div className="container mx-auto max-w-5xl">
        <SideMenu theme={theme} onChangeTheme={onChangeTheme}>
          {menuItems}
        </SideMenu>

        <a
          href="https://github.com/sponsors/4everTheOne"
          target="_blank"
          rel="noreferrer"
          aria-label={t('home.sponsor')}
          className="group fixed bottom-4 right-4 z-50 flex h-12 items-center justify-end rounded-full bg-white/90 shadow-lg backdrop-blur transition-all duration-200"
        >
          <span className="max-w-0 overflow-hidden whitespace-nowrap text-sm font-semibold text-red-700 opacity-0 transition-all duration-200 group-hover:max-w-48 group-hover:px-3 group-hover:opacity-100 group-focus-visible:max-w-48 group-focus-visible:px-3 group-focus-visible:opacity-100">
            {t('home.sponsor')}
          </span>
          <span className="flex h-12 w-12 shrink-0 items-center justify-center">
            <Heart className="text-red-700" size={24} weight="fill" />
          </span>
        </a>

        <div className={`my-12 md:my-16 flex flex-col ${stacked ? 'gap-8' : 'justify-around gap-12 md:gap-16 lg:flex-row'}`}>
          {children}
        </div>
      </div>
    </div>
  );
}
