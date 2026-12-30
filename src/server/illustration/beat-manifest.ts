import "server-only";
import type { IllustrationBeatType } from "@/contracts";

/** Beats enqueued when a world is first saved (more hooks arrive in later slices). */
export const CREATION_ILLUSTRATION_BEATS: readonly IllustrationBeatType[] = [
  "world_intro",
  "first_meeting",
];
