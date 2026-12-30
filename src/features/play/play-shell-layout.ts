/** Portrait main column height: expanded footer uses a 60/40 split; collapsed footer yields space to the story. */
export function playMainPortraitHeightClasses(footerExpanded: boolean | undefined): string {
  if (footerExpanded === false) {
    return "portrait-play:min-h-0";
  }
  return "portrait-play:max-h-[60dvh] portrait-play:min-h-[60dvh]";
}
