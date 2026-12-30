import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { BackLink } from "@/components/back-link";
import { filterAcademyBranchSources } from "@/features/creator/branch-sources";
import { GuidedRomanceCreator } from "@/features/creator/guided-romance-creator";
import { readAuthConfig } from "@/server/auth/config";
import { requireSession } from "@/server/auth/require-session";
import { loadLibrary } from "@/server/world-data/load";

export const metadata: Metadata = { title: "Guided romance setup" };

export default async function RomanceNewWorldPage({
  searchParams,
}: {
  searchParams: Promise<{ benchmark?: string | string[] }>;
}) {
  const { benchmark } = await searchParams;
  const session = await requireSession();
  const library = await loadLibrary(session.userId);
  const branchSources = filterAcademyBranchSources(library.worlds);
  const partnerLibraryAvailable = readAuthConfig()?.partnerPasscode !== null;

  return (
    <AppShell
      portraitPinFooter
      header={
        <>
          <BackLink href="/worlds/new" />
          <h1 className="flex-1 font-serif text-lg font-semibold">Guided romance</h1>
        </>
      }
    >
      <GuidedRomanceCreator
        branchSources={branchSources}
        partnerLibraryAvailable={partnerLibraryAvailable}
        benchmarkPreset={benchmark}
      />
    </AppShell>
  );
}
