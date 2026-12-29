import { cookies } from "next/headers";
import { AppShell } from "@/components/app-shell";
import { parseTheme, THEME_COOKIE } from "@/components/theme";
import { Library } from "@/features/library/library";
import { LibraryHeader } from "@/features/library/library-header";
import { requireSession } from "@/server/auth/require-session";
import { loadLibrary } from "@/server/world-data/load";

export default async function LibraryPage() {
  const session = await requireSession();
  const [data, cookieStore] = await Promise.all([loadLibrary(session.userId), cookies()]);
  return (
    <AppShell
      header={
        <LibraryHeader
          userId={session.userId}
          initialTheme={parseTheme(cookieStore.get(THEME_COOKIE)?.value)}
        />
      }
    >
      <Library data={data} />
    </AppShell>
  );
}
