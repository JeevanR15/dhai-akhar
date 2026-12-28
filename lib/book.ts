import type { PDFDocumentProxy } from "pdfjs-dist";

// A whole book as a PDF. The file is opened here, in the browser, and is never uploaded.
// Only a picture of the page being read is sent, like a photo, because the text stored
// inside PDFs in Indian languages often has missing or shuffled letters.

let open: { file: Blob; pdf: Promise<PDFDocumentProxy> } | null = null;

async function load(file: Blob) {
  if (open?.file === file) return open.pdf;
  const pdf = (async () => {
    const reader = await import("pdfjs-dist/legacy/build/pdf.mjs");
    reader.GlobalWorkerOptions.workerSrc = "/pdf/pdf.worker.min.mjs";
    return reader.getDocument({
      data: await file.arrayBuffer(), cMapUrl: "/pdf/cmaps/", standardFontDataUrl: "/pdf/standard_fonts/", wasmUrl: "/pdf/wasm/",
    }).promise;
  })().catch((e) => {
    open = null;
    throw new Error(e?.name === "PasswordException" ? "This PDF has a password. Remove the password, then open it again."
      : "This PDF can't be opened. It may be damaged. Try another copy.");
  });
  open = { file, pdf };
  return pdf;
}

export const pagesIn = async (file: Blob) => (await load(file)).numPages;

// Page 1 is the first page. The picture is about as sharp as a good photo.
export async function pictureOf(file: Blob, page: number): Promise<File> {
  const sheet = await (await load(file)).getPage(page), size = sheet.getViewport({ scale: 1 });
  const viewport = sheet.getViewport({ scale: 1800 / Math.max(size.width, size.height) });
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  await sheet.render({ canvas, viewport, background: "#fff" }).promise;
  sheet.cleanup();
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.88));
  if (!blob) throw new Error("This page couldn't be drawn. Try the next one.");
  return new File([blob], "page.jpg", { type: "image/jpeg" });
}

// The book and the pages already read are kept in this browser, so it opens where the person stopped
// and no page is paid for twice. There is one book at a time.
function store<T>(mode: IDBTransactionMode, use: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((done, fail) => {
    const request = indexedDB.open("dhai-akhar", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("book");
    request.onerror = () => fail(request.error);
    request.onsuccess = () => {
      const db = request.result, asked = use(db.transaction("book", mode).objectStore("book"));
      asked.onsuccess = () => { done(asked.result); db.close(); };
      asked.onerror = () => { fail(asked.error); db.close(); };
    };
  });
}
export const keep = (key: string, value: unknown) => store("readwrite", (s) => s.put(value, key)).catch(() => {}); // no room: it still works until the page is closed
export const kept = <T,>(key: string) => store("readonly", (s) => s.get(key) as IDBRequest<T | undefined>).catch(() => undefined);
export const forgetBook = () => store("readwrite", (s) => s.clear()).catch(() => {});
