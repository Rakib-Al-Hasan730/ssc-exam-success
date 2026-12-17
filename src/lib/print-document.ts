/** Print only content already visible to the caller; never fetch answer keys here. */
export const PRINT_CSS = `
@page { size: A4; margin: 18mm 14mm 18mm;
  @top-left { content: "RAKIB’S EDUCATION"; font: 9pt sans-serif; color: #334155; }
  @bottom-right { content: "Page " counter(page) " / " counter(pages); font: 9pt sans-serif; color: #334155; }
}
* { box-sizing: border-box; }
html, body { margin: 0; background: #fff; color: #111827; }
body { font-family: "Hind Siliguri", "Inter", sans-serif; font-size: 11pt; line-height: 1.65; }
.print-heading { border-bottom: 2px solid #1e3a8a; margin-bottom: 6mm; padding-bottom: 4mm; }
h1 { font-size: 20pt; line-height: 1.4; } h2 { font-size: 15pt; } h3 { font-size: 12pt; }
h1,h2,h3,h4 { break-after: avoid; margin: 3mm 0; color: #172554; }
p { margin: 2mm 0; orphans: 3; widows: 3; }
.print-content :not(.katex *) { max-width: 100%; height: auto; min-height: 0; position: static; overflow: visible; }
.print-content :not(.katex *):not(.katex) { color: #111827; background: transparent; box-shadow: none; text-shadow: none; }
article, .answer-review-item { border: 1px solid #cbd5e1; border-radius: 2mm; padding: 4mm; margin: 4mm 0; }
article { break-inside: auto; } .answer-review-item { break-inside: avoid; }
.math-text { white-space: pre-wrap; overflow-wrap: anywhere; }
.katex { font-size: 1.05em; white-space: normal; } .katex-display { margin: 3mm 0; }
.katex-display > .katex { white-space: nowrap; }
table { width: 100%; border-collapse: collapse; font-size: 10pt; }
thead { display: table-header-group; } tr { break-inside: avoid; }
th,td { border: 1px solid #cbd5e1; padding: 2mm; text-align: left; overflow-wrap: anywhere; }
img { max-width: 100%; max-height: 230mm; object-fit: contain; break-inside: avoid; }
a { color: #172554; text-decoration: none; overflow-wrap: anywhere; }
.print-content { overflow-wrap: anywhere; }
.print-content > div { margin-bottom: 4mm; }
.print-content svg { display: none; }
* { print-color-adjust: exact; }
@media screen { body { max-width: 210mm; margin: auto; padding: 14mm; } }
`;

const escapeHtml = (text: string) => text.replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char] ?? char));

export function buildPrintDocument(content: HTMLElement, title: string, lang: string, styles: string): string {
  const clone = content.cloneNode(true) as HTMLElement;
  // Never include forms, debug dumps, navigation or iframe source in an export.
  clone.querySelectorAll('button,form,input,textarea,select,nav,iframe,script,pre,[data-no-print],[hidden],.pointer-events-none').forEach(node => node.remove());
  clone.querySelectorAll('[aria-hidden="true"]').forEach(node => { if (!node.closest('.katex')) node.remove(); });
  clone.querySelectorAll('details').forEach(node => node.setAttribute('open', ''));
  clone.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
  clone.querySelectorAll('[style]').forEach(node => { if (!node.closest('.katex')) node.removeAttribute('style'); });
  clone.querySelectorAll('img').forEach(node => { node.loading = 'eager'; });
  return `<!doctype html><html lang="${lang === 'bn' ? 'bn' : 'en'}"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title>${styles}<style>${PRINT_CSS}</style></head><body><header class="print-heading"><h1>${escapeHtml(title)}</h1><p>RAKIB’S EDUCATION</p></header><main class="print-content">${clone.innerHTML}</main></body></html>`;
}

export function printStyleLinks(): string {
  // Copy only the established font and math styles, not the mobile app's layout overrides.
  return Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]'))
    .filter(link => link.href.includes('fonts.googleapis.com') || link.id === 'ssc-katex-css')
    .map(link => link.outerHTML).join('');
}