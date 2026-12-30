"use client";

import {
  BookUser,
  ScrollText,
  SlidersHorizontal,
  User,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { flushSync } from "react-dom";
import { useRouter } from "next/navigation";
import type { ApiErrorBody, DrawerData } from "@/contracts";
import { PlayerErrorAlert } from "@/features/player-error-alert";
import { recordRecentIssue } from "@/features/play/recent-issues";
import { RecentIssuesPanel } from "./recent-issues-panel";
import { DiscardDialog } from "./discard-dialog";
import {
  DRAWER_SECTIONS,
  normalizeDrawerSection,
  onOpenWorldDrawer,
  type DrawerSection,
  type OpenWorldDrawerRequest,
} from "./open-world-drawer";
import { PeopleSection } from "./sections/people-section";
import { SettingsSection } from "./sections/settings-section";
import { StoryQualityExportPanel } from "./story-quality-export-panel";
import { StorySection } from "./sections/story-section";
import { TimelineSection } from "./sections/timeline-section";
import { YouSection } from "./sections/you-section";
import { SETTING_NAMES } from "./setting-options";
import { useStoryEditor } from "./use-story-editor";
import { useWorldSettings, type SettingName } from "./use-world-settings";

const TABS: Record<DrawerSection, { label: string; Icon: LucideIcon }> = {
  you: { label: "You", Icon: User },
  people: { label: "People", Icon: Users },
  story: { label: "Story", Icon: ScrollText },
  settings: { label: "Settings", Icon: SlidersHorizontal },
};

/**
 * The header button and the panel it opens. It shows whatever the page last loaded,
 * so `router.refresh()` updates it, open or closed. `openWorldDrawer()` opens it
 * from elsewhere on the page.
 */
export function WorldDrawer({ data }: { data: DrawerData }) {
  const router = useRouter();
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const discardDialog = useRef<HTMLDialogElement>(null);
  const activeTab = useRef<HTMLButtonElement>(null);
  const pressedBackdrop = useRef(false);

  const [section, setSection] = useState<DrawerSection>("you");
  const [rowHighlight, setRowHighlight] = useState<string | undefined>();
  // "closing" keeps the contents in place while the panel slides away.
  const [phase, setPhase] = useState<"closed" | "open" | "closing">("closed");
  const [discardIntent, setDiscardIntent] = useState<"close" | "read">("close");

  const settings = useWorldSettings(data.world.id, data.settings);
  const story = useStoryEditor(data.world.id, data.storySoFar);
  const [showSettingsToast, setShowSettingsToast] = useState(false);
  const [drawerError, setDrawerError] = useState<ApiErrorBody | null>(null);
  const [issuesRefresh, setIssuesRefresh] = useState(0);
  const reportDrawerError = (error: ApiErrorBody) => {
    recordRecentIssue(error, "Codex");
    setDrawerError(error);
    setIssuesRefresh((value) => value + 1);
  };
  useEffect(() => {
    if (settings.status !== "saved") return;
    // Brief confirmation after each successful save; timer clears it without another edit.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- toast follows async save status
    setShowSettingsToast(true);
    const timer = window.setTimeout(() => setShowSettingsToast(false), 4000);
    return () => window.clearTimeout(timer);
  }, [settings.status]);

  const open = ({ section: requested, highlight }: OpenWorldDrawerRequest = {}) => {
    const panel = dialog.current;
    if (!panel) return;
    // Rendered before the dialog opens, so there is something to focus.
    flushSync(() => {
      const hasRestoredEdits = story.restore();
      if (requested !== undefined) setSection(normalizeDrawerSection(requested) ?? "you");
      else if (hasRestoredEdits) setSection("story");
      setRowHighlight(highlight);
      setPhase("open");
    });
    if (panel.open) return;
    panel.showModal();
    activeTab.current?.focus();
  };

  const openOnRequest = useEffectEvent(open);
  useEffect(() => onOpenWorldDrawer((requested) => openOnRequest(requested)), []);

  // The page behind must not scroll. The gutter stops it from shifting when its scrollbar goes.
  useEffect(() => {
    if (phase !== "open") return;
    const { style } = document.documentElement;
    style.overflow = "hidden";
    style.scrollbarGutter = "stable";
    return () => {
      style.overflow = "";
      style.scrollbarGutter = "";
    };
  }, [phase]);

  const askToDiscard = (intent: "close" | "read") => {
    if (!discardDialog.current) return;
    setDiscardIntent(intent);
    discardDialog.current.returnValue = "";
    discardDialog.current.showModal();
  };

  const requestClose = () => {
    if (story.isDirty) askToDiscard("close");
    else dialog.current?.close();
  };

  const onClosed = async () => {
    setPhase("closing");
    setRowHighlight(undefined);
    story.stopIfUnchanged();
    settings.clearMessages();
    setShowSettingsToast(false);
    // The browser returns focus by itself, except that Safari does not focus a tapped button.
    if (document.activeElement === document.body) trigger.current?.focus();
    const animations = dialog.current?.getAnimations() ?? [];
    await Promise.allSettled(animations.map((animation) => animation.finished));
    if (!dialog.current?.open) setPhase("closed");
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Escape" || event.nativeEvent.isComposing) return;
    // Handled here because browsers let a second Escape skip the cancel event.
    event.preventDefault();
    requestClose();
  };

  const isBackdrop = (event: PointerEvent | React.MouseEvent) => event.target === dialog.current;

  const failedSettings = Object.keys(settings.failures) as SettingName[];

  return (
    <>
      <button
        ref={trigger}
        type="button"
        aria-label="Open Codex"
        title="Codex"
        aria-haspopup="dialog"
        onClick={() => open()}
        className="-mr-2 flex size-11 shrink-0 touch-manipulation items-center justify-center rounded-full text-muted hover:text-ink portrait-play:w-auto portrait-play:gap-1 portrait-play:px-2"
      >
        <BookUser aria-hidden className="size-5 shrink-0" />
        <span className="hidden text-sm font-medium portrait-play:inline">Codex</span>
      </button>

      {showSettingsToast && phase === "open" && (
        <div
          role="status"
          className="fixed inset-x-4 bottom-[calc(env(safe-area-inset-bottom)+1rem)] z-30 mx-auto max-w-md rounded-lg border border-line bg-surface px-4 py-3 text-center text-sm shadow-lg"
        >
          Saved. New rules apply from the next turn.
        </div>
      )}

      {phase === "closed" && failedSettings.length > 0 && (
        <div
          role="alert"
          className="fixed inset-x-4 top-[calc(env(safe-area-inset-top)+4rem)] z-20 mx-auto flex max-w-md items-center justify-between gap-3 rounded-lg border border-danger bg-surface p-3"
        >
          <p>{failedSettings.map((name) => SETTING_NAMES[name]).join(", ")}: change not saved.</p>
          <button
            type="button"
            onClick={() => open({ section: "settings" })}
            className="min-h-11 shrink-0 rounded-lg border border-line px-4 font-medium"
          >
            Review
          </button>
        </div>
      )}

      <dialog
        ref={dialog}
        aria-label="Codex"
        onClose={onClosed}
        onCancel={(event) => {
          event.preventDefault();
          requestClose();
        }}
        onKeyDown={onKeyDown}
        // Selecting text and letting go over the backdrop is not a tap on the backdrop.
        onPointerDown={(event) => {
          pressedBackdrop.current = isBackdrop(event);
        }}
        onClick={(event) => {
          if (pressedBackdrop.current && isBackdrop(event)) requestClose();
        }}
        className="fixed inset-y-0 right-0 left-auto z-20 m-0 h-dvh max-h-none w-[min(26rem,92vw)] max-w-none translate-x-full bg-surface text-ink transition-[translate,display,overlay] transition-discrete duration-250 ease-out backdrop:bg-black/50 backdrop:opacity-0 backdrop:transition-[opacity,display,overlay] backdrop:transition-discrete backdrop:duration-250 open:translate-x-0 open:backdrop:opacity-100 motion-reduce:transition-none motion-reduce:backdrop:transition-none starting:open:translate-x-full starting:open:backdrop:opacity-0"
      >
        {phase !== "closed" && (
          <div className="flex h-full flex-col pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)]">
            <div className="flex items-center justify-between gap-3 py-1 pr-2 pl-4">
              <h2 className="min-w-0 truncate text-sm text-muted">{data.world.title}</h2>
              <button
                type="button"
                aria-label="Close Codex"
                onClick={requestClose}
                className="flex size-11 shrink-0 items-center justify-center rounded-full text-muted hover:text-ink"
              >
                <X aria-hidden className="size-5" />
              </button>
            </div>
            <Tabs
              id={id}
              sections={DRAWER_SECTIONS}
              selected={section}
              selectedRef={activeTab}
              hasUnsavedStory={story.isDirty}
              onSelect={setSection}
            />
            <div
              key={section}
              id={`${id}-panel`}
              role="tabpanel"
              aria-labelledby={`${id}-${section}`}
              tabIndex={0}
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-4 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] outline-offset-[-2px]"
            >
              {drawerError && (
                <div className="mb-4">
                  <PlayerErrorAlert error={drawerError} />
                </div>
              )}
              {section === "you" && (
                <YouSection
                  worldId={data.world.id}
                  character={data.character}
                  world={data.world}
                  inventory={data.inventory}
                  factions={data.factions}
                  highlightName={rowHighlight}
                  onInventoryError={reportDrawerError}
                />
              )}
              {section === "people" && (
                <PeopleSection
                  npcs={data.npcs}
                  factions={data.factions}
                  highlightName={rowHighlight}
                />
              )}
              {section === "settings" && (
                <>
                  <SettingsSection
                    editor={settings}
                    preset={data.world.preset}
                    centralConflict={data.world.centralConflict}
                    modelUsageMeter={data.modelUsageMeter}
                  />
                  {data.qualityExportEnabled && (
                    <StoryQualityExportPanel
                      input={{
                        world: data.world,
                        settings: settings.settings,
                        storySoFar: data.storySoFar,
                        npcs: data.npcs,
                        factions: data.factions,
                        recentScenes: data.recentScenes,
                      }}
                    />
                  )}
                </>
              )}
              {section === "story" && (
                <>
                  <StorySection
                    editor={story}
                    onCancel={() => (story.isDirty ? askToDiscard("read") : story.discard())}
                  />
                  <TimelineSection
                    worldId={data.world.id}
                    turnCount={data.world.turnCount}
                    consequences={data.settings.consequences}
                    undoAvailable={data.undoAvailable}
                    onRewound={() => {
                      setDrawerError(null);
                      router.refresh();
                    }}
                    onError={reportDrawerError}
                  />
                </>
              )}
            </div>
            <RecentIssuesPanel refreshKey={issuesRefresh} />
          </div>
        )}
      </dialog>

      <DiscardDialog
        ref={discardDialog}
        onKeep={() => setSection("story")}
        onDiscard={() => {
          story.discard();
          if (discardIntent === "close") dialog.current?.close();
        }}
      />
    </>
  );
}

function Tabs({
  id,
  sections,
  selected,
  selectedRef,
  hasUnsavedStory,
  onSelect,
}: {
  id: string;
  sections: readonly DrawerSection[];
  selected: DrawerSection;
  selectedRef: React.RefObject<HTMLButtonElement | null>;
  hasUnsavedStory: boolean;
  onSelect: (section: DrawerSection) => void;
}) {
  const onKeyDown = (event: KeyboardEvent) => {
    const last = sections.length - 1;
    const index = sections.indexOf(selected);
    const target = {
      ArrowRight: index === last ? 0 : index + 1,
      ArrowLeft: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    flushSync(() => onSelect(sections[target]!));
    selectedRef.current?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label="Codex sections"
      onKeyDown={onKeyDown}
      className="grid shrink-0 grid-cols-4 gap-1 border-b border-line px-3 pb-2"
    >
      {sections.map((section) => {
        const { label, Icon } = TABS[section];
        const isSelected = section === selected;
        const isUnsaved = section === "story" && hasUnsavedStory;
        return (
          <button
            key={section}
            ref={isSelected ? selectedRef : undefined}
            id={`${id}-${section}`}
            type="button"
            role="tab"
            aria-selected={isSelected}
            aria-controls={`${id}-panel`}
            tabIndex={isSelected ? 0 : -1}
            onClick={() => onSelect(section)}
            className="flex min-h-11 items-center justify-center gap-1.5 rounded-lg text-sm text-muted hover:text-ink aria-selected:bg-accent aria-selected:font-medium aria-selected:text-on-accent"
          >
            <Icon aria-hidden className="size-4 shrink-0" />
            <span className="truncate">{label}</span>
            {isUnsaved && (
              <>
                <span aria-hidden className="size-2 shrink-0 rounded-full bg-current" />
                <span className="sr-only">(unsaved edits)</span>
              </>
            )}
          </button>
        );
      })}
    </div>
  );
}
