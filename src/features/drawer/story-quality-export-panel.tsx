"use client";

import { useState } from "react";
import { copyTextToClipboard } from "@/features/copy-to-clipboard";
import { buildStoryQualityBundle, type StoryQualityBundleInput } from "./story-quality-bundle";

export function StoryQualityExportPanel({ input }: { input: StoryQualityBundleInput }) {
  const [notes, setNotes] = useState("");
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);

  const copy = async () => {
    const text = buildStoryQualityBundle({
      ...input,
      testerNotes: notes,
    });
    const ok = await copyTextToClipboard(text);
    if (!ok) {
      setCopyError(true);
      setCopied(false);
      window.setTimeout(() => setCopyError(false), 4000);
      return;
    }
    setCopyError(false);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2500);
  };

  return (
    <section className="mt-10 border-t border-line pt-6" aria-labelledby="quality-export-heading">
      <h3 id="quality-export-heading" className="font-medium">
        Copy story debug bundle
      </h3>
      <p className="mt-1 text-sm text-muted">
        Paste into chat for a quality review: world rules, rolling summary, People, and the last few
        turns. Hidden plot and secret facts are never included.
      </p>
      <label className="mt-4 block text-sm font-medium" htmlFor="quality-export-notes">
        Tester notes (optional)
      </label>
      <textarea
        id="quality-export-notes"
        value={notes}
        onChange={(event) => setNotes(event.target.value)}
        rows={2}
        maxLength={400}
        placeholder="e.g. Romance felt flat around turns 10–15"
        className="mt-1 w-full resize-none rounded-lg border border-muted bg-canvas px-3 py-2 text-base"
      />
      <button
        type="button"
        onClick={() => void copy()}
        className="mt-4 min-h-11 w-full rounded-lg bg-accent px-4 text-sm font-medium text-on-accent"
      >
        Copy for quality review
      </button>
      {copied && (
        <p role="status" className="mt-2 text-center text-sm text-muted">
          Copied
        </p>
      )}
      {copyError && (
        <p role="alert" className="mt-2 text-center text-sm text-danger">
          Could not copy. Select and copy manually if your browser blocked the clipboard.
        </p>
      )}
    </section>
  );
}
