"use client";

import dynamic from "next/dynamic";
import {
  BookHeart,
  Globe,
  ScrollText,
  SlidersHorizontal,
  User,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type FormEvent,
  type ReactNode,
} from "react";
import type { ApiErrorBody, LibraryWorldSummary } from "@/contracts";
import { createWorld, type CreationProgress } from "./create-world";
import { CreationProgressView } from "./creation-progress";
import {
  clearDraft,
  findProblems,
  storeDraft,
  toRequest,
  type Draft,
  type DraftStorageKey,
  type Field,
  type Step,
} from "./draft";
import { PlayerErrorAlert } from "@/features/player-error-alert";
import { recordRecentIssue } from "@/features/play/recent-issues";
import type { PresetOption } from "./options";
import { CREATOR_FOOTER_POSITION } from "./creator-footer-chrome";
import { WorldStep } from "./world-step";

export interface StepProps {
  draft: Draft;
  onChange: (draft: Draft) => void;
  /** Empty until the player tries to move on. */
  errors: Partial<Record<Field, string>>;
  presets?: readonly PresetOption[];
  branchSources?: readonly LibraryWorldSummary[];
  partnerLibraryAvailable?: boolean;
}

function StepLoading() {
  return (
    <div role="status" className="flex flex-col gap-2" aria-label="Loading step">
      <div className="h-20 rounded-lg border border-line bg-surface motion-safe:animate-pulse" />
      <div className="h-20 rounded-lg border border-line bg-surface motion-safe:animate-pulse" />
    </div>
  );
}

const CharacterStep = dynamic(
  () => import("./character-step").then((module) => module.CharacterStep),
  { loading: StepLoading },
);

const RulesStep = dynamic(() => import("./rules-step").then((module) => module.RulesStep), {
  loading: StepLoading,
});

const PremiseStep = dynamic(() => import("./premise-step").then((module) => module.PremiseStep), {
  loading: StepLoading,
});

const StoryModeStep = dynamic(
  () => import("./story-mode-step").then((module) => module.StoryModeStep),
  { loading: StepLoading },
);

export type WizardStepDef = {
  step: Step;
  label: string;
  Icon: LucideIcon;
  Panel: ComponentType<StepProps>;
  presets?: readonly PresetOption[];
};

const CLASSIC_STEPS: WizardStepDef[] = [
  { step: "world", label: "World", Icon: Globe, Panel: WorldStep },
  { step: "story", label: "Story", Icon: BookHeart, Panel: StoryModeStep },
  { step: "character", label: "Character", Icon: User, Panel: CharacterStep },
  { step: "rules", label: "Rules", Icon: SlidersHorizontal, Panel: RulesStep },
  { step: "premise", label: "Premise", Icon: ScrollText, Panel: PremiseStep },
];

export interface CreatorWizardProps {
  storageKey: DraftStorageKey;
  initialDraft: () => Draft;
  loadDraft: () => Draft;
  steps?: WizardStepDef[];
  unlockPath?: string;
  startOverDraft: () => Draft;
  /** Shown above the active step panel (guided header, etc.). */
  topBanner?: ReactNode;
  /** Extra content above the bottom bar (step progress, etc.). */
  footerHint?: (ctx: { step: Step; stepIndex: number; stepCount: number }) => ReactNode;
  primaryCtaLabel?: (ctx: { step: Step; nextLabel: string | null; failed: boolean }) => string;
  branchSources?: readonly LibraryWorldSummary[];
  partnerLibraryAvailable?: boolean;
}

export function buildClassicSteps(): WizardStepDef[] {
  return CLASSIC_STEPS;
}

export function CreatorWizard({
  storageKey,
  initialDraft,
  loadDraft: loadDraftFromStorage,
  steps = CLASSIC_STEPS,
  unlockPath = "/worlds/new",
  startOverDraft,
  topBanner,
  footerHint,
  primaryCtaLabel,
  branchSources = [],
  partnerLibraryAvailable = false,
}: CreatorWizardProps) {
  const router = useRouter();
  const [draft, setDraft] = useState(initialDraft);
  const [step, setStep] = useState<Step>(steps[0]!.step);
  const [showsProblems, setShowsProblems] = useState(false);
  const [fieldToFocus, setFieldToFocus] = useState<{ field: Field } | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [progress, setProgress] = useState<CreationProgress | null>(null);
  const [failure, setFailure] = useState<ApiErrorBody | null>(null);
  const attempt = useRef<AbortController | null>(null);
  const stepScroll = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- single client-only restore after hydration
    setDraft(loadDraftFromStorage());
  }, [loadDraftFromStorage]);

  useEffect(
    () => () => {
      attempt.current?.abort();
      attempt.current = null;
    },
    [],
  );

  useEffect(() => {
    if (fieldToFocus) document.getElementById(`field-${fieldToFocus.field}`)?.focus();
  }, [fieldToFocus]);

  const stepIndex = steps.findIndex((entry) => entry.step === step);
  const active = steps[stepIndex] ?? steps[0]!;
  const { Panel, presets } = active;
  const nextStep = steps[stepIndex + 1];
  const problems = findProblems(draft);
  const errors = showsProblems
    ? Object.fromEntries(problems.map(({ field, message }) => [field, message]))
    : {};

  function change(next: Draft) {
    setDraft(next);
    storeDraft(next, storageKey);
    setFailure(null);
  }

  function goTo(target: Step) {
    setStep(target);
    setShowsProblems(false);
    stepScroll.current?.scrollTo({ top: 0 });
    window.scrollTo({ top: 0 });
  }

  async function create() {
    if (attempt.current) return;
    const request = toRequest(draft);
    const controller = new AbortController();
    attempt.current = controller;
    setIsCreating(true);
    setProgress(null);
    setFailure(null);
    window.scrollTo({ top: 0 });

    const result = await createWorld(request, setProgress, controller.signal);
    if (controller.signal.aborted) return;
    if ("worldId" in result) {
      clearDraft(storageKey);
      router.replace(`/worlds/${result.worldId}`);
      router.refresh();
      return;
    }
    attempt.current = null;
    recordRecentIssue(result.error, "Create world");
    setFailure(result.error);
    setIsCreating(false);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const problem = problems.find((entry) => !nextStep || entry.step === step);
    if (problem) {
      setStep(problem.step);
      setShowsProblems(true);
      setFieldToFocus({ field: problem.field });
    } else if (nextStep) {
      goTo(nextStep.step);
    } else {
      void create();
    }
  }

  if (isCreating) return <CreationProgressView preset={draft.preset} progress={progress} />;

  const nextLabel = nextStep?.label ?? null;
  const submitLabel =
    primaryCtaLabel?.({ step, nextLabel, failed: failure !== null }) ??
    (nextLabel ? `Next: ${nextLabel}` : failure ? "Try Again" : "Create World");

  const guidedFooter = footerHint !== undefined;
  const formBottomPadding = failure
    ? guidedFooter
      ? "pb-[calc(15rem+env(safe-area-inset-bottom))] portrait-play:pb-0"
      : "pb-[calc(15rem+env(safe-area-inset-bottom))] portrait-play:pb-0"
    : guidedFooter
      ? "pb-[calc(11.5rem+env(safe-area-inset-bottom))] portrait-play:pb-0"
      : "pb-[calc(11.5rem+env(safe-area-inset-bottom))] portrait-play:pb-0";

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className={`flex min-h-0 flex-1 flex-col ${formBottomPadding} portrait-play:overflow-hidden`}
    >
      <div
        ref={stepScroll}
        className="min-h-0 flex-1 overflow-y-auto portrait-play:overscroll-contain"
      >
        {topBanner}
        <div className="flex flex-col gap-8">
          <Panel
            draft={draft}
            onChange={change}
            errors={errors}
            presets={presets}
            branchSources={branchSources}
            partnerLibraryAvailable={partnerLibraryAvailable}
          />
        </div>
        <button
          type="button"
          onClick={() => {
            clearDraft(storageKey);
            const fresh = startOverDraft();
            setDraft(fresh);
            setFailure(null);
            goTo(steps[0]!.step);
          }}
          className="mt-6 min-h-11 text-sm text-muted underline underline-offset-4 hover:text-ink"
        >
          Start over
        </button>
      </div>

      <div className={CREATOR_FOOTER_POSITION}>
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-2 px-4 py-3">
          {footerHint?.({ step, stepIndex, stepCount: steps.length })}
          {failure && (
            <div className="flex flex-col gap-1">
              <PlayerErrorAlert error={failure} />
              <p className="text-sm text-muted">
                {failure.code === "unauthorized" ? (
                  <Link href={`/unlock?next=${unlockPath}`} className="text-danger underline">
                    Unlock Wayfarer
                  </Link>
                ) : (
                  "Your choices are all still here."
                )}
              </p>
            </div>
          )}
          <nav aria-label="Setup steps" className="flex gap-1">
            {steps.map(({ step: target, label, Icon }) => {
              const isCurrent = target === step;
              return (
                <button
                  key={target}
                  type="button"
                  aria-current={isCurrent ? "step" : undefined}
                  aria-label={label}
                  title={label}
                  onClick={() => goTo(target)}
                  className="flex min-h-11 min-w-11 flex-1 items-center justify-center gap-1.5 rounded-lg text-sm font-medium text-muted aria-[current=step]:bg-surface aria-[current=step]:text-ink portrait-play:flex-col portrait-play:gap-0.5 portrait-play:px-0.5"
                >
                  <Icon aria-hidden className="size-4 shrink-0" />
                  <span
                    className={
                      isCurrent
                        ? "portrait-play:text-xs portrait-play:leading-none"
                        : "portrait-play:sr-only"
                    }
                  >
                    {label}
                  </span>
                </button>
              );
            })}
          </nav>
          <button type="submit" className="btn-primary min-h-12">
            {submitLabel}
          </button>
        </div>
      </div>
    </form>
  );
}
