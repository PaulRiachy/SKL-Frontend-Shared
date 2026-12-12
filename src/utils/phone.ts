// Phone numbers travel as E.164 ("+96170204041") and are shown grouped ("+961 70 204 041").
// No native imports: the mock backend uses normalizePhone too.

/** E.164 after removing spaces, dashes, dots and brackets, or null when it isn't an international number. */
export function normalizePhone(raw: string): string | null {
  const phone = raw.replace(/[\s\-.()⁦-⁩‎‏]/g, '');
  return /^\+[1-9]\d{6,14}$/.test(phone) ? phone : null;
}

/** Groups Lebanese numbers ("+961 3 445 908", "+961 70 204 041"); any other number is shown as it came. */
export function formatPhone(phone: string): string {
  const m = /^\+961(\d{1,2})(\d{3})(\d{3})$/.exec(phone);
  return m ? `+961 ${m[1]} ${m[2]} ${m[3]}` : phone;
}
