// Copies the PDF reader's own files next to the site, so the browser can load them. Runs before dev and build.
import { cpSync } from 'node:fs';
const from = 'node_modules/pdfjs-dist/', to = 'public/pdf/';
cpSync(from + 'legacy/build/pdf.worker.min.mjs', to + 'pdf.worker.min.mjs');
for (const folder of ['wasm', 'cmaps', 'standard_fonts']) cpSync(from + folder, to + folder, { recursive: true });
