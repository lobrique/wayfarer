"use client";

import { Moon, Sun, Sunset, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { THEME_COLORS, THEME_COOKIE, THEMES, type Theme } from "./theme";

const OPTIONS: Record<Theme, { label: string; Icon: LucideIcon }> = {
  dark: { label: "Dark", Icon: Moon },
  light: { label: "Light", Icon: Sun },
  sepia: { label: "Warm sepia", Icon: Sunset },
};

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLORS[theme]);
  // A cookie rather than localStorage, so the server renders the right theme with no flash.
  document.cookie = `${THEME_COOKIE}=${theme}; path=/; max-age=31536000; samesite=lax`;
}

export function ThemeSwitcher({ initialTheme }: { initialTheme: Theme }) {
  const [theme, setTheme] = useState(initialTheme);

  return (
    <fieldset className="flex rounded-full border border-line bg-surface p-0.5">
      <legend className="sr-only">Theme</legend>
      {THEMES.map((option) => {
        const { label, Icon } = OPTIONS[option];
        return (
          <label
            key={option}
            title={label}
            className="flex size-10 cursor-pointer items-center justify-center rounded-full text-muted has-checked:bg-accent has-checked:text-on-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
          >
            <input
              type="radio"
              name="theme"
              value={option}
              checked={theme === option}
              onChange={() => {
                setTheme(option);
                applyTheme(option);
              }}
              className="sr-only"
            />
            <Icon aria-hidden className="size-[18px]" />
            <span className="sr-only">{label}</span>
          </label>
        );
      })}
    </fieldset>
  );
}
