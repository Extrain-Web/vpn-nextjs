// Helpers to keep emoji out of the UI (icons come from lucide-react instead).

const REGIONAL_INDICATOR = /[\u{1F1E6}-\u{1F1FF}]/u;
const EMOJI = /[\u{1F1E6}-\u{1F1FF}]|\p{Extended_Pictographic}|\u{FE0F}|\u{200D}|\u{20E3}/gu;

/** Removes emoji / pictographs from a string and tidies the leftover spacing. */
export function stripEmoji(value: string): string {
  if (!value) return value;
  return value
    .replace(EMOJI, "")
    .replace(/\s+([.,!?:;)])/g, "$1")
    .replace(/\(\s*\)/g, "")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

/**
 * Turns a flag emoji ("🇺🇸") into its country code ("US"). Plain codes are returned
 * upper-cased; anything else falls back to the first letters of the text.
 */
export function flagToCode(value: string | undefined | null): string {
  const v = (value ?? "").trim();
  if (!v) return "";
  if (REGIONAL_INDICATOR.test(v)) {
    const letters = [...v]
      .filter((ch) => REGIONAL_INDICATOR.test(ch))
      .map((ch) => String.fromCharCode((ch.codePointAt(0) ?? 0x1f1e6) - 0x1f1e6 + 65))
      .join("");
    if (letters) return letters.slice(0, 3);
  }
  return stripEmoji(v).replace(/[^a-z0-9]/gi, "").slice(0, 3).toUpperCase();
}
