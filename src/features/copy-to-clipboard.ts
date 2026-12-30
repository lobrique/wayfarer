/** Best-effort clipboard write that works in Safari and older WebViews. */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  const payload = text.trim();
  if (!payload) return false;

  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(payload);
      return true;
    } catch {
      // Fall through to the textarea path (common on iOS when async clipboard is blocked).
    }
  }

  if (typeof document === "undefined") return false;

  const area = document.createElement("textarea");
  area.value = payload;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.top = "0";
  area.style.left = "0";
  area.style.width = "2em";
  area.style.height = "2em";
  area.style.padding = "0";
  area.style.border = "none";
  area.style.outline = "none";
  area.style.boxShadow = "none";
  area.style.background = "transparent";
  document.body.appendChild(area);

  const selection = document.getSelection();
  const savedRange = selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : null;

  area.focus();
  area.select();
  area.setSelectionRange(0, payload.length);

  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }

  document.body.removeChild(area);

  if (selection) {
    selection.removeAllRanges();
    if (savedRange) selection.addRange(savedRange);
  }

  return ok;
}
