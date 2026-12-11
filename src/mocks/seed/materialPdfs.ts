// Demo PDFs for mock materials and library books (#28 viewer, mock mode). Built as data URIs so mock
// GET /files/{id} returns a link react-native-pdf can open without storage. Plain PDF 1.4, Helvetica, one
// title line + "Page n of N" per page. Non-Latin titles fall back to a generic caption (Helvetica has no
// Arabic glyphs). No native imports (the Postman export loads this in Node).

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** Base64 of a Latin-1 string (no btoa: Hermes and Node both work). Bit operations are the encoding itself. */
/* eslint-disable no-bitwise */
function base64Latin1(s: string): string {
  let out = '';
  for (let i = 0; i < s.length; i += 3) {
    const a = s.charCodeAt(i) & 0xff;
    const b = i + 1 < s.length ? s.charCodeAt(i + 1) & 0xff : NaN;
    const c = i + 2 < s.length ? s.charCodeAt(i + 2) & 0xff : NaN;
    const n = (a << 16) | ((b || 0) << 8) | (c || 0);
    out += B64[(n >> 18) & 63] + B64[(n >> 12) & 63];
    out += Number.isNaN(b) ? '=' : B64[(n >> 6) & 63];
    out += Number.isNaN(c) ? '=' : B64[n & 63];
  }
  return out;
}
/* eslint-enable no-bitwise */

/** PDF string literal: ASCII only, with ( ) \ escaped. */
function pdfText(s: string): string {
  const ascii = s
    .replace(/[‘’]/g, "'")
    .replace(/[“”«»]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/[ρ]/g, 'rho')
    .replace(/[^\x20-\x7e]/g, '');
  const text = ascii.trim().length >= 3 ? ascii : 'SKL class material';
  return text.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

/** A `pages`-page A4 PDF as a `data:application/pdf;base64,` URI. */
export function demoPdfUri(title: string, pages: number): string {
  const count = Math.max(1, Math.min(pages, 40));
  const objects: string[] = [];
  const pageIds: number[] = [];
  // 1 catalog, 2 pages, 3 font, then (page, content) pairs.
  for (let p = 0; p < count; p++) {
    pageIds.push(4 + p * 2);
  }
  objects[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  objects[2] = `<< /Type /Pages /Kids [${pageIds.map(id => `${id} 0 R`).join(' ')}] /Count ${count} >>`;
  objects[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>';
  for (let p = 0; p < count; p++) {
    const pageId = 4 + p * 2;
    const stream = [
      'BT /F1 22 Tf 56 760 Td',
      `(${pdfText(title)}) Tj`,
      'ET',
      'BT /F1 14 Tf 56 720 Td',
      `(Page ${p + 1} of ${count}) Tj`,
      'ET',
      'BT /F1 11 Tf 56 690 Td (Al-Arz School - demo document) Tj ET',
    ].join('\n');
    objects[pageId] =
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${pageId + 1} 0 R >>`;
    objects[pageId + 1] = `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`;
  }
  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [];
  for (let id = 1; id < objects.length; id++) {
    offsets[id] = pdf.length;
    pdf += `${id} 0 obj\n${objects[id]}\nendobj\n`;
  }
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length}\n0000000000 65535 f \n`;
  for (let id = 1; id < objects.length; id++) {
    pdf += `${String(offsets[id]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return `data:application/pdf;base64,${base64Latin1(pdf)}`;
}

/**
 * Mock videos have no real file (no encoder in the mock): the viewer shows its "can't play" state.
 * ADR-024: replace with a bundled sample when one is added.
 */
export const DEMO_VIDEO_URI = 'https://mock.skl.invalid/videos/demo.mp4';
