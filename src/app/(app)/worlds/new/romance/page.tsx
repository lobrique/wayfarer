import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { BackLink } from "@/components/back-link";
import { GuidedRomanceCreator } from "@/features/creator/guided-romance-creator";

export const metadata: Metadata = { title: "Guided romance setup" };

export default function RomanceNewWorldPage() {
  return (
    <AppShell
      header={
        <>
          <BackLink href="/worlds/new" />
          <h1 className="flex-1 font-serif text-lg font-semibold">Guided romance</h1>
        </>
      }
    >
      <GuidedRomanceCreator />
    </AppShell>
  );
}
