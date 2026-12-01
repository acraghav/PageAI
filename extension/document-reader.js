import mammoth from "mammoth";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";

const MAX_FILE_BYTES = 20 * 1024 * 1024;
const MAX_DOCUMENT_CHARS = 30000;
const MAX_PDF_PAGES = 100;
const PDF_WORKER_URL = chrome.runtime.getURL("vendor/pdf.worker.min.mjs");

pdfjsLib.GlobalWorkerOptions.workerSrc = PDF_WORKER_URL;

function enforceFileSize(file) {
  if (file.size > MAX_FILE_BYTES) {
    throw new Error("This file is larger than the 20 MB limit. Choose a smaller file.");
  }
  if (!file.size) {
    throw new Error("This file is empty.");
  }
}

async function extractPdfText(data) {
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(data),
    isEvalSupported: false,
    useSystemFonts: false,
  });
  let pageCount = 0;
  let pdfDocument;
  let documentDestroyed = false;

  try {
    pdfDocument = await loadingTask.promise;
    pageCount = pdfDocument.numPages;
    if (pageCount > MAX_PDF_PAGES) {
      throw new Error(`This PDF has ${pageCount} pages. Page2AI supports up to ${MAX_PDF_PAGES} pages per capture.`);
    }

    const pages = [];
    let characterCount = 0;
    let truncated = false;
    for (let pageNumber = 1; pageNumber <= pageCount; pageNumber += 1) {
      const page = await pdfDocument.getPage(pageNumber);
      const content = await page.getTextContent();
      const pageText = content.items
        .filter((item) => typeof item.str === "string")
        .map((item) => item.str)
        .join(" ")
        .trim();
      page.cleanup();

      if (characterCount + pageText.length > MAX_DOCUMENT_CHARS) {
        pages.push(pageText.slice(0, MAX_DOCUMENT_CHARS - characterCount));
        truncated = true;
        break;
      }

      pages.push(pageText);
      characterCount += pageText.length;
    }

    const text = pages.filter(Boolean).join("\n\n");
    documentDestroyed = true;
    await pdfDocument.destroy();
    if (!text.trim()) {
      throw new Error("No selectable text was found in this PDF. Scanned/image-only PDFs need OCR, which Page2AI does not currently provide.");
    }

    return { text, truncated, pageCount };
  } catch (error) {
    if (!documentDestroyed) {
      documentDestroyed = true;
      if (pdfDocument) {
        await pdfDocument.destroy();
      } else {
        await loadingTask.destroy();
      }
    }
    throw error;
  }
}

function stripHtml(html) {
  const parsed = new DOMParser().parseFromString(html, "text/html");
  for (const element of parsed.querySelectorAll("script, style, noscript, template, svg, nav, footer, form")) {
    element.remove();
  }
  return (parsed.querySelector("main, article, [role='main']") || parsed.body)?.innerText?.trim() || "";
}

export async function readDocumentFile(file) {
  enforceFileSize(file);
  const filename = file.name || "Selected document";
  const extension = filename.split(".").pop()?.toLowerCase();
  let text;
  let metadata = { sourceType: extension || "document" };
  let truncated = false;

  if (extension === "pdf" || file.type === "application/pdf") {
    const extracted = await extractPdfText(await file.arrayBuffer());
    text = extracted.text;
    truncated = extracted.truncated;
    metadata.pageCount = extracted.pageCount;
  } else if (extension === "docx" || file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
    const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
    text = result.value.trim();
    if (result.messages.length) {
      metadata.extractionNotes = result.messages.map((message) => message.message).slice(0, 3);
    }
  } else if (["txt", "md", "markdown"].includes(extension) || file.type.startsWith("text/plain")) {
    text = (await file.text()).trim();
  } else if (["html", "htm"].includes(extension) || file.type === "text/html") {
    text = stripHtml(await file.text());
  } else {
    throw new Error("Unsupported file type. Choose PDF, DOCX, TXT, Markdown, HTML, or HTM.");
  }

  if (!text) {
    throw new Error("No readable text was found in this file.");
  }

  if (text.length > MAX_DOCUMENT_CHARS) {
    text = text.slice(0, MAX_DOCUMENT_CHARS);
    truncated = true;
  }

  return {
    title: filename,
    url: `file: ${filename}`,
    description: "",
    text,
    truncated,
    metadata,
  };
}

export async function readPdfUrl(url) {
  let response;
  try {
    response = await fetch(url, { credentials: "include" });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error("The PDF host blocked extension access. Download the PDF and select the local file instead.");
    }
    throw error;
  }
  if (!response.ok) {
    throw new Error(`Could not read the PDF (HTTP ${response.status}). Try downloading it and using Choose file instead.`);
  }

  const contentType = response.headers.get("content-type") || "";
  if (!contentType.toLowerCase().includes("application/pdf") && !/\.pdf(?:$|[?#])/i.test(url)) {
    throw new Error("The current tab is not serving a PDF file.");
  }

  const contentLength = Number(response.headers.get("content-length") || 0);
  if (contentLength > MAX_FILE_BYTES) {
    throw new Error("This PDF is larger than the 20 MB limit. Try a smaller file.");
  }

  if (!response.body) {
    throw new Error("The PDF response could not be read. Download it and select the local file instead.");
  }

  const reader = response.body.getReader();
  const chunks = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }
      totalBytes += value.byteLength;
      if (totalBytes > MAX_FILE_BYTES) {
        await reader.cancel();
        throw new Error("This PDF is larger than the 20 MB limit. Download a smaller file and select it locally.");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const data = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    data.set(chunk, offset);
    offset += chunk.byteLength;
  }
  const extracted = await extractPdfText(data);

  return {
    title: url.split("/").pop()?.split(/[?#]/)[0] || "PDF document",
    url,
    description: "",
    text: extracted.text,
    truncated: extracted.truncated,
    metadata: { sourceType: "PDF", pageCount: extracted.pageCount },
  };
}
