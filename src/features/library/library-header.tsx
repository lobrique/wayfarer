import type { Theme } from "@/components/theme";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { LibraryAccountMenu } from "./library-account-menu";

export function LibraryHeader({
  userId,
  initialTheme,
}: {
  userId: "primary" | "partner";
  initialTheme: Theme;
}) {
  return (
    <>
      <span className="font-serif text-xl font-semibold tracking-tight">Wayfarer</span>
      <div className="flex items-center gap-2">
        <ThemeSwitcher initialTheme={initialTheme} />
        <LibraryAccountMenu userId={userId} />
      </div>
    </>
  );
}
