import "server-only";
import type { IllustrationBeatType, IllustrationBrief, WorldPreset } from "@/contracts";
import type { WorldBible } from "@/contracts/server";
import { ILLUSTRATION_BEAT_IDS } from "@/contracts";

export type BriefBuilderNpc = {
  id: string;
  role: string;
  isLoveInterest: boolean;
};

const PRESET_MOOD: Record<WorldPreset, string> = {
  low_magic_frontier: "Wide horizons and wary hope",
  cyberpunk_noir: "Neon rain and hard choices",
  deep_space_drift: "Quiet stars and long waits",
  modern_slice_of_life: "Soft light and small stakes",
  starlight_academy: "Hallways humming with possibility",
  rose_hall_university: "Old stone and new feelings",
  arcane_collegium: "Ink, candles, and practiced wonder",
  fake_dating_semester: "Staged smiles and real nerves",
  shogun_academy: "Discipline, cherry blossoms, honor tested",
  academy_of_houses: "Banners, rivalry, chosen loyalties",
  qa_anime_courtyard: "Courtyard laughter and friendly rivalry",
  custom: "A story taking its first breath",
};

const BEAT_FRAMING: Record<IllustrationBeatType, IllustrationBrief["framing"]> = {
  world_intro: "wide_establishing",
  first_meeting: "portrait_mid",
};

/**
 * Builds neutral illustration briefs from generated world bible fields only.
 * Never includes player-typed bio, passcodes, or hidden plot text.
 */
export function buildIllustrationBrief(
  beatType: IllustrationBeatType,
  input: {
    preset: WorldPreset;
    tone: string;
    bible: WorldBible;
    locationLabel: string;
    npcs: readonly BriefBuilderNpc[];
  },
): IllustrationBrief {
  const beatId = ILLUSTRATION_BEAT_IDS[beatType];
  const setting =
    beatType === "world_intro"
      ? `${input.locationLabel}: ${fictionSettingBlurb(input.bible.setting)}`
      : `${input.locationLabel} — ${fictionMeetingBlurb(input.bible.premise)}`;

  const cast =
    beatType === "first_meeting"
      ? meetingCast(input.npcs)
      : input.npcs
          .filter((npc) => npc.isLoveInterest)
          .slice(0, 2)
          .map((npc) => ({ npcId: npc.id, roleLabel: sanitizeRole(npc.role) }));

  return {
    beatType,
    beatId,
    setting,
    cast,
    mood: moodFromPreset(input.preset, input.tone),
    framing: BEAT_FRAMING[beatType],
    stylePreset: "storybook_soft",
  };
}

function moodFromPreset(preset: WorldPreset, tone: string): string {
  const base = PRESET_MOOD[preset];
  const toneHint = tone.trim().slice(0, 80);
  return toneHint ? `${base}; ${toneHint}` : base;
}

function fictionSettingBlurb(setting: string): string {
  const trimmed = setting.trim().slice(0, 200);
  return trimmed || "A frontier outpost at the edge of charted roads";
}

function fictionMeetingBlurb(premise: string): string {
  const trimmed = premise.trim().slice(0, 160);
  return trimmed || "Two paths cross for the first time";
}

function meetingCast(npcs: readonly BriefBuilderNpc[]): IllustrationBrief["cast"] {
  const lead = npcs.find((npc) => npc.isLoveInterest) ?? npcs[0];
  if (!lead) {
    return [{ roleLabel: "A stranger met on the road" }];
  }
  return [{ npcId: lead.id, roleLabel: sanitizeRole(lead.role) }];
}

function sanitizeRole(role: string): string {
  const trimmed = role.trim().slice(0, 80);
  return trimmed || "Travel companion";
}
