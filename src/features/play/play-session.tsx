"use client";

import { useRouter } from "next/navigation";
import {
  Fragment,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type {
  ApiErrorBody,
  Choice,
  Npc,
  PlayData,
  RollResult,
  Scene,
  TurnAction,
} from "@/contracts";
import { randomRequestId } from "@/random-request-id";
import type { ModelUsageStop } from "@/contracts";
import { loadEarlierScenes } from "./load-scenes";
import { OpeningCard, persistOpeningCardDismissed, readOpeningCardDismissed } from "./opening-card";
import { RecapCard, persistRecapCardDismissed, readRecapCardDismissed } from "./recap-card";
import { PlayEndedFooter, PlayFooter } from "./play-footer";
import { PlayHeader } from "./play-header";
import { NpcBottomSheet } from "./npc-bottom-sheet";
import { PlayShell } from "./play-shell";
import { SceneArticle } from "./scene-article";
import { recordRecentIssue } from "./recent-issues";
import { submitTurn } from "./submit-turn";
import { pendingSceneStatus, playTurnFooterStatus, shouldBufferNarration } from "./tap-to-roll";
import {
  isPinnedToBottom,
  isPortraitPlayViewport,
  scrollContainerToBottom,
  scrollTopAfterPrepend,
} from "./scroll-policy";
import { undoTurn } from "./undo-turn";
import { ILLUSTRATION_BEAT_IDS } from "@/contracts";
import { BeatIllustration } from "./beat-illustration";
import { useIllustrationJob } from "./use-illustration-job";
import { SceneCastBar } from "./scene-cast-bar";
import { npcsInSceneForCast } from "./scene-cast-roster";
import { EarlierScenesStack } from "./earlier-scenes-stack";
import { partitionLoadedScenes } from "./scene-compaction";
import { usePortraitPlayViewport } from "./use-portrait-play-viewport";

type PendingTurn = {
  requestId: string;
  turnNumber: number;
  userAction: string;
  roll: RollResult | null;
  narrative: string;
};

function actionLabel(action: TurnAction, choices: Choice[]): string {
  if (action.kind === "freeform") return action.text;
  return choices.find((choice) => choice.id === action.choiceId)?.text ?? "Your choice";
}

export function PlaySession({
  data,
  npcs,
  backLink,
  drawer,
  modelUsageStop,
  onModelUsageStopChange,
  deepScene,
  onDeepSceneChange,
}: {
  data: PlayData;
  npcs: Npc[];
  backLink: ReactNode;
  drawer: ReactNode;
  modelUsageStop: ModelUsageStop;
  onModelUsageStopChange: (stop: ModelUsageStop) => void;
  deepScene: boolean;
  onDeepSceneChange: (on: boolean) => void;
}) {
  const router = useRouter();
  const worldId = data.world.id;
  const illustrationsEnabled = data.illustrationsEnabled;
  const scrollContainerRef = useRef<HTMLElement>(null);
  const scrollEnd = useRef<HTMLDivElement>(null);
  const rollRevealedRef = useRef(false);
  const prevSceneCountRef = useRef(data.scenes.length);
  const scrollAfterSceneAppendRef = useRef(false);
  const prependScrollAnchorRef = useRef<{ scrollHeight: number; scrollTop: number } | null>(null);
  const earlierExpandAnchorRef = useRef<{ scrollHeight: number; scrollTop: number } | null>(null);
  const initialResumeScrollDoneRef = useRef(false);

  const scrollToLatest = useCallback(() => {
    scrollEnd.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, []);

  const [pinnedToBottom, setPinnedToBottom] = useState(true);
  const [contentBelowUnread, setContentBelowUnread] = useState(false);

  const readPinnedFromDom = useCallback(() => {
    const container = scrollContainerRef.current;
    if (!container) return true;
    return isPinnedToBottom(container);
  }, []);

  const scrollToLatestIfPinned = useCallback((): boolean => {
    if (!readPinnedFromDom()) return false;
    scrollToLatest();
    return true;
  }, [readPinnedFromDom, scrollToLatest]);

  const markContentBelowUnread = useCallback(() => {
    requestAnimationFrame(() => setContentBelowUnread(true));
  }, []);

  const jumpToLatest = useCallback(() => {
    setContentBelowUnread(false);
    scrollToLatest();
  }, [scrollToLatest]);

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const onScroll = () => {
      const pinned = isPinnedToBottom(container);
      setPinnedToBottom(pinned);
      if (pinned) setContentBelowUnread(false);
    };
    onScroll();
    container.addEventListener("scroll", onScroll, { passive: true });
    return () => container.removeEventListener("scroll", onScroll);
  }, []);

  const [scenes, setScenes] = useState(data.scenes);
  const [world, setWorld] = useState(data.world);
  const introBeatId = world.turnCount === 0 ? ILLUSTRATION_BEAT_IDS.world_intro : null;
  const illustrationJob = useIllustrationJob(worldId, introBeatId, illustrationsEnabled);
  const [hasEarlier, setHasEarlier] = useState(data.hasEarlier);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<PendingTurn | null>(null);
  const [rollRevealed, setRollRevealed] = useState(false);
  const [sceneAwaitingReveal, setSceneAwaitingReveal] = useState<Scene | null>(null);
  const [error, setError] = useState<ApiErrorBody | null>(null);
  const [loadingEarlier, setLoadingEarlier] = useState(false);
  const [undoAvailable, setUndoAvailable] = useState(data.undoAvailable);
  const [footerExpanded, setFooterExpanded] = useState(true);
  const [openingDismissed, setOpeningDismissed] = useState(() =>
    readOpeningCardDismissed(data.world.id),
  );
  const [recapDismissed, setRecapDismissed] = useState(() => readRecapCardDismissed(data.world.id));
  const [sheetNpc, setSheetNpc] = useState<Npc | null>(null);
  const [earlierScenesExpanded, setEarlierScenesExpanded] = useState(false);
  const portraitPlay = usePortraitPlayViewport();
  const tapToRoll = data.settings.tapToRoll;
  const sceneCastNpcs = useMemo(() => npcsInSceneForCast(npcs), [npcs]);
  const scenePartition = useMemo(() => partitionLoadedScenes(scenes), [scenes]);
  const portraitSceneCompaction = portraitPlay && scenePartition.shouldCompact;
  const visibleScenes = portraitSceneCompaction ? scenePartition.expanded : scenes;

  const setEarlierScenesExpandedWithScroll = useCallback((expanded: boolean) => {
    const container = scrollContainerRef.current;
    if (container) {
      earlierExpandAnchorRef.current = {
        scrollHeight: container.scrollHeight,
        scrollTop: container.scrollTop,
      };
    }
    setEarlierScenesExpanded(expanded);
  }, []);

  const dismissOpeningCard = useCallback(() => {
    persistOpeningCardDismissed(worldId);
    setOpeningDismissed(true);
  }, [worldId]);

  const dismissRecapCard = useCallback(() => {
    persistRecapCardDismissed(worldId);
    setRecapDismissed(true);
  }, [worldId]);

  // Mobile portrait: resume at the latest scene. Turn 0, stale reopen recap, and desktop stay at top.
  useLayoutEffect(() => {
    if (initialResumeScrollDoneRef.current) return;
    const container = scrollContainerRef.current;
    if (!container || scenes.length === 0) return;

    if (!isPortraitPlayViewport()) {
      initialResumeScrollDoneRef.current = true;
      return;
    }

    const readerModeTurnZero = world.turnCount === 0 && !openingDismissed;
    const recapWouldShow =
      Boolean(data.playRecap) && !recapDismissed && !readerModeTurnZero && world.ending === null;
    if (readerModeTurnZero || recapWouldShow) {
      initialResumeScrollDoneRef.current = true;
      return;
    }

    const scrollNow = () => {
      scrollContainerToBottom(container);
      setPinnedToBottom(true);
      setContentBelowUnread(false);
      initialResumeScrollDoneRef.current = true;
    };

    scrollNow();
    requestAnimationFrame(scrollNow);
  }, [
    scenes.length,
    world.turnCount,
    openingDismissed,
    recapDismissed,
    data.playRecap,
    world.ending,
  ]);

  useEffect(() => {
    rollRevealedRef.current = rollRevealed;
  }, [rollRevealed]);

  // A refresh after this tab's own turn brings nothing new, and must not disturb what the
  // player is typing. Only a turn or undo from elsewhere replaces what is shown.
  const [loaded, setLoaded] = useState(data);
  if (data !== loaded) {
    setLoaded(data);
    if (!busy) {
      if (data.world.turnCount !== world.turnCount) {
        setScenes(data.scenes);
        setWorld(data.world);
        setHasEarlier(data.hasEarlier);
      }
      setUndoAvailable(data.undoAvailable);
    }
  }

  const latestScene = scenes.at(-1);
  const ended = world.ending !== null;
  const footerChoices = ended || busy || pending ? [] : (latestScene?.choices ?? []);
  const turnStatusMessage = playTurnFooterStatus(pending, tapToRoll, rollRevealed);
  const waitingOnTurn = busy && footerChoices.length === 0;
  const layoutFooterExpanded = waitingOnTurn ? false : footerExpanded;

  useEffect(() => {
    if (!pending?.narrative) return;
    if (!scrollToLatestIfPinned()) markContentBelowUnread();
  }, [pending?.narrative, scrollToLatestIfPinned, markContentBelowUnread]);

  useEffect(() => {
    if (!pending) return;
    if (!scrollToLatestIfPinned()) markContentBelowUnread();
  }, [pending?.turnNumber, scrollToLatestIfPinned, markContentBelowUnread, pending]);

  useEffect(() => {
    const previous = prevSceneCountRef.current;
    prevSceneCountRef.current = scenes.length;
    if (scenes.length > previous && scrollAfterSceneAppendRef.current) {
      scrollAfterSceneAppendRef.current = false;
      if (!scrollToLatestIfPinned()) markContentBelowUnread();
    }
  }, [scenes.length, scrollToLatestIfPinned, markContentBelowUnread]);

  useLayoutEffect(() => {
    const anchor = prependScrollAnchorRef.current;
    if (!anchor) return;
    prependScrollAnchorRef.current = null;
    const container = scrollContainerRef.current;
    if (!container) return;
    container.scrollTop = scrollTopAfterPrepend(
      anchor.scrollHeight,
      anchor.scrollTop,
      container.scrollHeight,
    );
  }, [scenes]);

  useLayoutEffect(() => {
    const anchor = earlierExpandAnchorRef.current;
    if (!anchor) return;
    earlierExpandAnchorRef.current = null;
    const container = scrollContainerRef.current;
    if (!container) return;
    container.scrollTop = scrollTopAfterPrepend(
      anchor.scrollHeight,
      anchor.scrollTop,
      container.scrollHeight,
    );
  }, [earlierScenesExpanded, scenes]);

  const showError = useCallback((body: ApiErrorBody) => {
    recordRecentIssue(body, "Turn");
    setError(body);
  }, []);

  const revealRoll = useCallback(() => {
    rollRevealedRef.current = true;
    setRollRevealed(true);
    if (sceneAwaitingReveal) {
      scrollAfterSceneAppendRef.current = true;
      setScenes((current) => [...current, sceneAwaitingReveal]);
      setSceneAwaitingReveal(null);
      setPending(null);
      router.refresh();
    }
  }, [sceneAwaitingReveal, router]);

  const runTurn = useCallback(
    async (action: TurnAction) => {
      if (busy || ended || !latestScene) return;
      const requestId = randomRequestId();
      const turnNumber = world.turnCount + 1;
      const userAction = actionLabel(action, latestScene.choices);
      setContentBelowUnread(false);
      const container = scrollContainerRef.current;
      if (container) scrollContainerToBottom(container);
      else scrollEnd.current?.scrollIntoView({ behavior: "auto", block: "end" });
      setBusy(true);
      setError(null);
      rollRevealedRef.current = false;
      setRollRevealed(false);
      setSceneAwaitingReveal(null);
      setPending({ requestId, turnNumber, userAction, roll: null, narrative: "" });
      if (container) {
        requestAnimationFrame(() => scrollContainerToBottom(container));
      }

      const controller = new AbortController();
      try {
        const result = await submitTurn(
          worldId,
          {
            requestId,
            turnNumber,
            action,
            modelUsageStop:
              modelUsageStop === data.settings.modelUsageStop ? undefined : modelUsageStop,
            deepScene,
          },
          (event) => {
            if (event.type === "roll") {
              setPending((current) => (current ? { ...current, roll: event.roll } : current));
            } else if (event.type === "narration_delta") {
              setPending((current) =>
                current ? { ...current, narrative: current.narrative + event.text } : current,
              );
            } else if (event.type === "narration_reset") {
              setPending((current) => (current ? { ...current, narrative: "" } : current));
            } else if (event.type === "turn_completed") {
              setWorld(event.world);
              if (data.settings.consequences !== "hardcore" && event.world.turnCount > 0) {
                setUndoAvailable(true);
              }
              const waitForReveal =
                tapToRoll && event.scene.roll !== null && !rollRevealedRef.current;
              if (waitForReveal) {
                setSceneAwaitingReveal(event.scene);
                setPending((current) =>
                  current
                    ? {
                        ...current,
                        roll: event.scene.roll,
                        narrative: event.scene.narrativeText,
                      }
                    : current,
                );
              } else {
                scrollAfterSceneAppendRef.current = true;
                setScenes((current) => [...current, event.scene]);
                setPending(null);
              }
              router.refresh();
            } else if (event.type === "turn_failed") {
              setPending(null);
              showError(event.error);
            }
          },
          controller.signal,
        );

        if (!result.ok) {
          setPending((current) => {
            if (current) showError(result.error);
            return null;
          });
        }
      } finally {
        setBusy(false);
      }
    },
    [
      busy,
      ended,
      latestScene,
      world.turnCount,
      worldId,
      modelUsageStop,
      data.settings.modelUsageStop,
      data.settings.consequences,
      deepScene,
      router,
      showError,
      tapToRoll,
    ],
  );

  const handleUndo = useCallback(async () => {
    if (busy || world.turnCount < 1) return;
    setBusy(true);
    setError(null);
    const result = await undoTurn(worldId, world.turnCount);
    if (result.ok) {
      setScenes((current) => current.slice(0, -1));
      setWorld(result.body.world);
      setUndoAvailable(
        data.settings.consequences === "forgiving" && result.body.world.turnCount > 0,
      );
      router.refresh();
    } else {
      showError(result.error);
    }
    setBusy(false);
  }, [busy, world.turnCount, worldId, router, showError, data.settings.consequences]);

  const loadEarlier = async () => {
    const first = scenes[0];
    if (!first || loadingEarlier) return;
    const container = scrollContainerRef.current;
    if (container) {
      prependScrollAnchorRef.current = {
        scrollHeight: container.scrollHeight,
        scrollTop: container.scrollTop,
      };
    }
    setLoadingEarlier(true);
    try {
      const page = await loadEarlierScenes(worldId, first.turnNumber);
      setScenes((current) => [...page.scenes, ...current]);
      setHasEarlier(page.hasEarlier);
    } catch {
      showError({
        code: "internal",
        message: "Could not load earlier scenes. Try again.",
        retryable: true,
      });
    } finally {
      setLoadingEarlier(false);
    }
  };

  const showOpeningCard = world.turnCount === 0 && !openingDismissed && !ended;
  const loveInterestCount = npcs.filter((npc) => npc.isLoveInterest).length;
  const showRecapCard = Boolean(data.playRecap) && !recapDismissed && !showOpeningCard && !ended;
  const showJumpToLatest = !pinnedToBottom && Boolean(pending ?? contentBelowUnread);

  return (
    <PlayShell
      mainRef={scrollContainerRef}
      footerExpanded={layoutFooterExpanded}
      header={
        <>
          {backLink}
          <PlayHeader world={world} />
          {drawer}
        </>
      }
      footer={
        ended ? (
          <PlayEndedFooter
            canUndo={undoAvailable}
            onUndo={() => void handleUndo()}
            busy={busy}
            error={error}
          />
        ) : (
          <PlayFooter
            choices={footerChoices}
            storyMode={world.storyMode}
            rngFrequency={data.settings.rngFrequency}
            consequences={data.settings.consequences}
            modelUsageStop={modelUsageStop}
            onModelUsageStopChange={onModelUsageStopChange}
            deepScene={deepScene}
            onDeepSceneChange={onDeepSceneChange}
            canUndo={undoAvailable}
            onUndo={() => void handleUndo()}
            onChoice={(choiceId) => void runTurn({ kind: "choice", choiceId })}
            onFreeform={(text) => void runTurn({ kind: "freeform", text })}
            busy={busy}
            error={error}
            turnStatusMessage={turnStatusMessage}
            onFooterExpandedChange={setFooterExpanded}
            turnOptionsEnabled={data.turnOptionsEnabled}
          />
        )
      }
    >
      <div className="relative flex flex-col gap-8 portrait-play:gap-6">
        {!showOpeningCard && !ended && (!portraitPlay || data.sceneCastBarPortraitEnabled) && (
          <SceneCastBar npcs={sceneCastNpcs} onNpcPress={setSheetNpc} />
        )}
        {showOpeningCard && (
          <OpeningCard
            world={world}
            protagonistName={data.protagonistName}
            protagonistGoal={data.protagonistGoal}
            openingPremise={data.openingPremise}
            openingSetting={data.openingSetting}
            loveInterestMode={data.settings.loveInterestMode}
            loveInterestCount={loveInterestCount}
            illustrationsEnabled={illustrationsEnabled}
            illustrationJob={illustrationJob}
            onDismiss={dismissOpeningCard}
          />
        )}
        {showRecapCard && data.playRecap && (
          <RecapCard text={data.playRecap} onDismiss={dismissRecapCard} />
        )}
        {ended && (
          <p className="rounded-lg border border-line bg-surface px-4 py-3 text-sm text-muted">
            This story has ended: {world.ending!.reason}
          </p>
        )}
        {hasEarlier && (
          <button
            type="button"
            disabled={loadingEarlier || busy}
            onClick={() => void loadEarlier()}
            className="min-h-11 self-center rounded-lg border border-line px-4 text-sm text-muted disabled:opacity-50"
          >
            {loadingEarlier ? "Loading…" : "Read earlier scenes"}
          </button>
        )}
        {portraitSceneCompaction && scenePartition.collapsed.length > 0 && (
          <EarlierScenesStack
            collapsed={scenePartition.collapsed}
            expanded={earlierScenesExpanded}
            illustrationsEnabled={illustrationsEnabled}
            showOpeningCard={showOpeningCard}
            introBeatId={introBeatId}
            world={world}
            illustrationJob={illustrationJob}
            npcs={npcs}
            onNpcPress={setSheetNpc}
            onExpandedChange={setEarlierScenesExpandedWithScroll}
          />
        )}
        {visibleScenes.map((scene) => (
          <Fragment key={scene.id}>
            {illustrationsEnabled && !showOpeningCard && scene.turnNumber === 0 && introBeatId && (
              <BeatIllustration world={world} job={illustrationJob} className="mb-4" />
            )}
            <SceneArticle scene={scene} npcs={npcs} onNpcPress={setSheetNpc} />
          </Fragment>
        ))}
        {pending && (
          <SceneArticle
            scene={{
              turnNumber: pending.turnNumber,
              userAction: pending.userAction,
              roll: pending.roll,
              narrativeText: "",
              changes: [],
            }}
            streamingText={
              shouldBufferNarration(tapToRoll, pending.roll, rollRevealed)
                ? pendingSceneStatus(
                    tapToRoll,
                    pending.roll,
                    rollRevealed,
                    pending.narrative.length,
                  )
                : pending.narrative ||
                  pendingSceneStatus(
                    tapToRoll,
                    pending.roll,
                    rollRevealed,
                    pending.narrative.length,
                  )
            }
            tapToRoll={tapToRoll}
            rollRevealed={rollRevealed}
            onRevealRoll={revealRoll}
            npcs={npcs}
            onNpcPress={setSheetNpc}
          />
        )}
        {showJumpToLatest && (
          <div className="pointer-events-none sticky bottom-2 z-[5] -mt-4 flex justify-center portrait-play:bottom-1">
            <button
              type="button"
              data-testid="play-jump-to-latest"
              onClick={jumpToLatest}
              className="pointer-events-auto min-h-11 rounded-full border border-line bg-canvas/95 px-4 py-2 text-sm font-medium text-ink shadow-sm backdrop-blur-sm"
            >
              Jump to latest
            </button>
          </div>
        )}
        <div ref={scrollEnd} />
      </div>
      {sheetNpc && <NpcBottomSheet npc={sheetNpc} onClose={() => setSheetNpc(null)} />}
    </PlayShell>
  );
}
