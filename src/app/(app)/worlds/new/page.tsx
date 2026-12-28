import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { BackLink } from "@/components/back-link";
import { WorldCreator } from "@/features/creator/world-creator";

export const metadata: Metadata = { title: "New world" };

export default function NewWorldPage() {
  return (
    <AppShell
      header={
        <>
          <BackLink />
          <h1 className="flex-1 font-serif text-lg font-semibold">New world</h1>
        </>
      }
    >
      <WorldCreator />
    </AppShell>
  );
}
