import type { IllustrationBrief } from "@/contracts";

/** Turns a stored brief into a single positive prompt for image backends. */
export function illustrationPromptFromBrief(brief: IllustrationBrief): string {
  const cast = brief.cast.map((member) => member.roleLabel).join(", ");
  const framing = framingHint(brief.framing);
  const style = styleHint(brief.stylePreset);
  return [
    style,
    framing,
    brief.setting,
    cast ? `Featuring: ${cast}` : undefined,
    `Mood: ${brief.mood}`,
    "No text, no watermark, no logos.",
  ]
    .filter(Boolean)
    .join(". ");
}

function framingHint(framing: IllustrationBrief["framing"]): string {
  switch (framing) {
    case "portrait_close":
      return "Tight portrait framing, face and shoulders";
    case "portrait_mid":
      return "Mid-shot portrait, figure from waist up";
    case "wide_establishing":
      return "Wide establishing scene, environment visible";
  }
}

function styleHint(preset: IllustrationBrief["stylePreset"]): string {
  switch (preset) {
    case "storybook_soft":
      return "Soft storybook illustration, painterly, warm light";
    case "saga_painted":
      return "Epic painted fantasy illustration, rich color";
  }
}
