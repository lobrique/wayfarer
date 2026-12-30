"use client";

import type { LibraryWorldSummary } from "@/contracts";
import {
  BookHeart,
  GitBranch,
  Globe,
  ScrollText,
  SlidersHorizontal,
  Sparkles,
  User,
  Users,
  Handshake,
  EyeOff,
} from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  DRAFT_STORAGE_KEYS,
  loadDraft,
  newRomanceGuidedBenchmarkDraft,
  newRomanceGuidedDraft,
  romanceGuidedDraftHasProgress,
} from "./draft";
import { CreatorWizard, type WizardStepDef } from "./creator-wizard";
import { ROMANCE_GUIDED_STEPS, romanceGuidedStepIndex } from "./guided-setup";
import { GuidedWelcomeStep } from "./guided-welcome-step";
import { BranchWorldStep } from "./branch-world-step";
import { CastScopeStep } from "./cast-scope-step";
import { SHOW_SHARED_COOP_STEP } from "./creator-feature-flags";
import { SharedCoopStep } from "./shared-coop-step";
import { TwistRevealStep } from "./twist-reveal-step";
import { InspiredByStep } from "./inspired-by-step";
import {
  isQaGenreTestPreset,
  parseRomanceBenchmarkPreset,
  ROMANCE_GUIDED_PRESETS,
} from "./qa-genre-presets";
import { CharacterStep } from "./character-step";
import { RulesStep } from "./rules-step";
import { PremiseStep } from "./premise-step";
import { StoryModeStep } from "./story-mode-step";
import { CREATOR_FOOTER_POSITION } from "./creator-footer-chrome";
import { WorldStep } from "./world-step";

const GUIDED_STEPS: WizardStepDef[] = [
  { step: "inspired_by", label: "Inspired by", Icon: Sparkles, Panel: InspiredByStep },
  { step: "branch_world", label: "Branch", Icon: GitBranch, Panel: BranchWorldStep },
  { step: "cast_scope", label: "Cast", Icon: Users, Panel: CastScopeStep },
  ...(SHOW_SHARED_COOP_STEP
    ? ([
        {
          step: "shared_coop" as const,
          label: "Co-op",
          Icon: Handshake,
          Panel: SharedCoopStep,
        },
      ] as const)
    : []),
  { step: "twist_reveal", label: "Twist", Icon: EyeOff, Panel: TwistRevealStep },
  {
    step: "world",
    label: "Academy",
    Icon: Globe,
    Panel: WorldStep,
    presets: ROMANCE_GUIDED_PRESETS,
  },
  { step: "story", label: "Story", Icon: BookHeart, Panel: StoryModeStep },
  { step: "character", label: "You", Icon: User, Panel: CharacterStep },
  { step: "rules", label: "Rules", Icon: SlidersHorizontal, Panel: RulesStep },
  { step: "premise", label: "Opening", Icon: ScrollText, Panel: PremiseStep },
];

function GuidedStepProgress({ stepIndex, stepCount }: { stepIndex: number; stepCount: number }) {
  return (
    <p className="text-center text-xs font-medium tracking-wide text-muted uppercase">
      Step {stepIndex + 1} of {stepCount}
      <span className="mt-1 block font-normal text-muted normal-case">
        {ROMANCE_GUIDED_STEPS[stepIndex]?.label ?? "Setup"}
      </span>
    </p>
  );
}

function GuidedWelcome({
  onBegin,
  onResume,
  canResume,
}: {
  onBegin: () => void;
  onResume: () => void;
  canResume: boolean;
}) {
  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (canResume) onResume();
    else onBegin();
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex min-h-0 flex-1 flex-col overflow-hidden pb-32 portrait-play:pb-0"
    >
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <GuidedWelcomeStep />
      </div>
      <div className={CREATOR_FOOTER_POSITION}>
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-2 px-4 py-3">
          <button type="submit" className="btn-primary min-h-12">
            {canResume ? "Continue guided setup" : "Begin guided setup"}
          </button>
        </div>
      </div>
    </form>
  );
}

export function GuidedRomanceCreator({
  branchSources = [],
  partnerLibraryAvailable = false,
  benchmarkPreset: benchmarkPresetParam,
}: {
  branchSources?: readonly LibraryWorldSummary[];
  partnerLibraryAvailable?: boolean;
  /** From `?benchmark=qa_anime_courtyard` — skips welcome and preselects the QA preset. */
  benchmarkPreset?: string | string[];
}) {
  const benchmarkPreset = parseRomanceBenchmarkPreset(benchmarkPresetParam);
  const [phase, setPhase] = useState<"welcome" | "wizard">("welcome");
  const [canResume, setCanResume] = useState(false);

  const loadRomance = useCallback(() => loadDraft(DRAFT_STORAGE_KEYS.romanceGuided), []);

  const loadRomanceForWizard = useCallback(() => {
    const saved = loadRomance();
    if (benchmarkPreset && !romanceGuidedDraftHasProgress(saved)) {
      return newRomanceGuidedBenchmarkDraft(benchmarkPreset);
    }
    return saved;
  }, [benchmarkPreset, loadRomance]);

  useEffect(() => {
    const saved = loadRomance();
    const resume = romanceGuidedDraftHasProgress(saved);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- client-only gate for welcome
    setCanResume(resume);
    if (resume) setPhase("wizard");
    else if (benchmarkPreset) setPhase("wizard");
  }, [benchmarkPreset, loadRomance]);

  const draftFactory = useCallback(
    () =>
      benchmarkPreset ? newRomanceGuidedBenchmarkDraft(benchmarkPreset) : newRomanceGuidedDraft(),
    [benchmarkPreset],
  );

  if (phase === "welcome") {
    return (
      <GuidedWelcome
        canResume={canResume}
        onBegin={() => {
          loadRomance();
          setPhase("wizard");
        }}
        onResume={() => setPhase("wizard")}
      />
    );
  }

  return (
    <CreatorWizard
      storageKey={DRAFT_STORAGE_KEYS.romanceGuided}
      initialDraft={draftFactory}
      loadDraft={loadRomanceForWizard}
      steps={GUIDED_STEPS}
      branchSources={branchSources}
      partnerLibraryAvailable={partnerLibraryAvailable}
      unlockPath={
        benchmarkPreset ? `/worlds/new/romance?benchmark=${benchmarkPreset}` : "/worlds/new/romance"
      }
      startOverDraft={draftFactory}
      topBanner={
        <p className="mb-2 text-sm leading-relaxed text-muted">
          {benchmarkPreset && isQaGenreTestPreset(benchmarkPreset)
            ? "QA genre benchmark — relationship defaults with the test courtyard preset selected."
            : "Guided romance setup — academy presets and relationship-forward defaults."}
        </p>
      }
      footerHint={({ step, stepCount }) => {
        const index = romanceGuidedStepIndex(step);
        if (index < 0) return null;
        return <GuidedStepProgress stepIndex={index} stepCount={stepCount} />;
      }}
      primaryCtaLabel={({ nextLabel, failed }) =>
        nextLabel ? `Next: ${nextLabel}` : failed ? "Try Again" : "Create academy world"
      }
    />
  );
}
