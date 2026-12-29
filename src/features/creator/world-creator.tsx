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
import { useEffect, useRef, useState, type ComponentType, type FormEvent } from "react";
import type { ApiErrorBody } from "@/contracts";
import { createWorld, type CreationProgress } from "./create-world";
import { CreationProgressView } from "./creation-progress";
import {
  clearDraft,
  findProblems,
  loadDraft,
  newDraft,
  storeDraft,
  toRequest,
  type Draft,
  type Field,
  type Step,
} from "./draft";
import { PlayerErrorAlert } from "@/features/player-error-alert";
import { WorldStep } from "./world-step";

export interface StepProps {
  draft: Draft;
  onChange: (draft: Draft) => void;
  /** Empty until the player tries to move on. */
  errors: Partial<Record<Field, string>>;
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

const STEPS: {
  step: Step;
  label: string;
  Icon: LucideIcon;
  Panel: ComponentType<StepProps>;
}[] = [
  { step: "world", label: "World", Icon: Globe, Panel: WorldStep },
  { step: "story", label: "Story", Icon: BookHeart, Panel: StoryModeStep },
  { step: "character", label: "Character", Icon: User, Panel: CharacterStep },
  { step: "rules", label: "Rules", Icon: SlidersHorizontal, Panel: RulesStep },
  { step: "premise", label: "Premise", Icon: ScrollText, Panel: PremiseStep },
];

/** Restores a saved draft from browser storage after the server-rendered shell hydrates. */
export function WorldCreator() {
  const router = useRouter();
  const [draft, setDraft] = useState(newDraft);
  const [step, setStep] = useState<Step>("world");
  const [showsProblems, setShowsProblems] = useState(false);
  const [fieldToFocus, setFieldToFocus] = useState<{ field: Field } | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [progress, setProgress] = useState<CreationProgress | null>(null);
  const [failure, setFailure] = useState<ApiErrorBody | null>(null);
  const attempt = useRef<AbortController | null>(null);

  useEffect(() => {
    // Restoring from localStorage cannot run during SSR and must not change the server HTML.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- single client-only restore after hydration
    setDraft(loadDraft());
  }, []);

  // Leaving the page stops listening. The server finishes the world regardless.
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

  const stepIndex = STEPS.findIndex((entry) => entry.step === step);
  const { Panel } = STEPS[stepIndex]!;
  const nextStep = STEPS[stepIndex + 1];
  const problems = findProblems(draft);
  const errors = showsProblems
    ? Object.fromEntries(problems.map(({ field, message }) => [field, message]))
    : {};

  function change(next: Draft) {
    setDraft(next);
    storeDraft(next);
    setFailure(null);
  }

  function goTo(target: Step) {
    setStep(target);
    setShowsProblems(false);
    window.scrollTo({ top: 0 });
  }

  async function create() {
    // A ref, so a second tap in the same frame is ignored too.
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
      clearDraft();
      // Replaces this page, so Back from the new world goes to the library.
      router.replace(`/worlds/${result.worldId}`);
      // Otherwise Back shows the library as it was before this world existed.
      router.refresh();
      return;
    }
    attempt.current = null;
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

  return (
    <form onSubmit={handleSubmit} noValidate className={failure ? "pb-60" : "pb-40"}>
      <div className="flex flex-col gap-8">
        <Panel draft={draft} onChange={change} errors={errors} />
      </div>
      <button
        type="button"
        onClick={() => {
          clearDraft();
          setDraft(newDraft());
          setFailure(null);
          goTo("world");
        }}
        className="mt-6 min-h-11 text-sm text-muted underline underline-offset-4 hover:text-ink"
      >
        Start over
      </button>

      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-canvas px-safe pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-2 px-4 py-3">
          {failure && (
            <div className="flex flex-col gap-1">
              <PlayerErrorAlert error={failure} />
              <p className="text-sm text-muted">
                {failure.code === "unauthorized" ? (
                  <>
                    <Link href="/unlock?next=/worlds/new" className="text-danger underline">
                      Unlock Wayfarer
                    </Link>
                  </>
                ) : (
                  "Your choices are all still here."
                )}
              </p>
            </div>
          )}
          <nav aria-label="Setup steps" className="flex gap-1">
            {STEPS.map(({ step: target, label, Icon }) => (
              <button
                key={target}
                type="button"
                aria-current={target === step ? "step" : undefined}
                onClick={() => goTo(target)}
                className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg text-sm font-medium text-muted aria-[current=step]:bg-surface aria-[current=step]:text-ink"
              >
                <Icon aria-hidden className="size-4" />
                {label}
              </button>
            ))}
          </nav>
          <button type="submit" className="btn-primary min-h-12">
            {nextStep ? `Next: ${nextStep.label}` : failure ? "Try Again" : "Create World"}
          </button>
        </div>
      </div>
    </form>
  );
}
