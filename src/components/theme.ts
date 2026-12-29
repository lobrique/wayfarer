export const THEMES = ["dark", "light", "sepia"] as const;
export type Theme = (typeof THEMES)[number];

export const THEME_COOKIE = "wayfarer_theme";
export const DEFAULT_THEME: Theme = "dark";

/** Browser chrome colour for each theme. Matches --canvas in globals.css. */
export const THEME_COLORS: Record<Theme, string> = {
  dark: "#13181d",
  light: "#eef1ef",
  sepia: "#ebe0cc",
};

export function parseTheme(value: string | undefined): Theme {
  return THEMES.find((theme) => theme === value) ?? DEFAULT_THEME;
}
