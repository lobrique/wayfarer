import type { CastSize, RomancePov, StoryScope } from "@/contracts/cast-scope";

export const CAST_SIZE_OPTIONS: {
  value: CastSize;
  label: string;
  description: string;
}[] = [
  {
    value: "tight",
    label: "Tight circle",
    description: "You plus a few recurring faces — intimacy over crowds.",
  },
  {
    value: "balanced",
    label: "Balanced ensemble",
    description: "A house, club, or class orbit with room for rivalry and allies.",
  },
  {
    value: "wide",
    label: "Wide campus cast",
    description: "Many named threads — gossip, staff, and rivals keep crossing paths.",
  },
];

export const ROMANCE_POV_OPTIONS: {
  value: RomancePov;
  label: string;
  description: string;
}[] = [
  {
    value: "you_led",
    label: "You-led",
    description: "Scenes stay on your choices, nerves, and heartbeat.",
  },
  {
    value: "dual_heartbeat",
    label: "Dual heartbeat",
    description: "Your arc and one other person's inner weather share the lens.",
  },
  {
    value: "ensemble_threads",
    label: "Ensemble threads",
    description: "Several relationship arcs get airtime; you still drive every decision.",
  },
];

export const STORY_SCOPE_OPTIONS: {
  value: StoryScope;
  label: string;
  description: string;
}[] = [
  {
    value: "one_corner",
    label: "One corner",
    description: "Mostly one dorm wing, studio, or squad room — depth over travel.",
  },
  {
    value: "campus",
    label: "Full campus",
    description: "Quads, halls, and festivals across the school grounds.",
  },
  {
    value: "campus_and_town",
    label: "Campus & town",
    description: "The academy plus nearby streets, markets, and holiday escapes.",
  },
];
