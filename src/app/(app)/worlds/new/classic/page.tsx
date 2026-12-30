import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { BackLink } from "@/components/back-link";
import { WorldCreator } from "@/features/creator/world-creator";

export const metadata: Metadata = { title: "Classic setup" };

export default function ClassicNewWorldPage() {
  return (
    <AppShell
      portraitPinFooter
      header={
        <>
          <BackLink href="/worlds/new" />
          <h1 className="flex-1 font-serif text-lg font-semibold">Classic setup</h1>
        </>
      }
    >
      <WorldCreator />
    </AppShell>
  );
}
