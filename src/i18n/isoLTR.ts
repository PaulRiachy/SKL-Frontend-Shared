// Bidi isolation (Blueprint §2.6, CONVENTIONS "Styling").
// Clocks, numbers, phone numbers and codes such as ARZ-S-1041 stay left-to-right inside Arabic text.

/** U+2066 LEFT-TO-RIGHT ISOLATE … U+2069 POP DIRECTIONAL ISOLATE. */
export const LRI = '⁦';
export const PDI = '⁩';

/** Wraps an LTR fragment so it keeps its order inside RTL text. Safe to use in LTR text too. */
export function isoLTR(fragment: string | number): string {
  return `${LRI}${fragment}${PDI}`;
}

/** Removes isolate marks again (for tests, copy-to-clipboard and accessibility labels). */
export function stripBidi(text: string): string {
  return text.replace(/[⁦-⁩‎‏]/g, '');
}
