import JSZip from 'jszip';
import type { AttachmentKind, NoteAttachment } from '../types/study.ts';

const MAX_EXTRACTED_CHARS = 22_000;

const ALLOWED_YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtu.be',
]);

const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

export function parseYouTubeUrlStrict(
  rawUrl: string
):
  | { ok: true; videoId: string; canonicalUrl: string }
  | { ok: false; error: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { ok: false, error: 'Tempel link video YouTube terlebih dahulu ya.' };
  }

  let candidate = trimmed;
  if (!/^https?:\/\//i.test(candidate)) {
    candidate = `https://${candidate}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return {
      ok: false,
      error: 'Format link YouTube belum valid. Contoh: https://youtu.be/... atau https://www.youtube.com/watch?v=...',
    };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return {
      ok: false,
      error: 'Link YouTube harus menggunakan protokol http atau https ya.',
    };
  }

  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_YOUTUBE_HOSTS.has(host)) {
    return {
      ok: false,
      error: 'Saat ini hanya mendukung link dari youtube.com atau youtu.be ya.',
    };
  }

  let videoId = '';
  const pathParts = parsed.pathname.split('/').filter(Boolean);

  if (host === 'youtu.be') {
    videoId = pathParts[0] ?? '';
  } else if (parsed.pathname.startsWith('/watch')) {
    videoId = parsed.searchParams.get('v') ?? '';
  } else if (
    pathParts.length >= 2 &&
    ['shorts', 'embed', 'live', 'v'].includes(pathParts[0])
  ) {
    videoId = pathParts[1] ?? '';
  }

  if (!YOUTUBE_ID_REGEX.test(videoId)) {
    return {
      ok: false,
      error: 'ID video YouTube tidak ditemukan di link tersebut. Pastikan link mengarah ke satu video ya.',
    };
  }

  return {
    ok: true,
    videoId,
    canonicalUrl: `https://www.youtube.com/watch?v=${videoId}`,
  };
}

export function decodeXmlEntities(input: string): string {
  return input
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&#(\d+);/g, (_, dec: string) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&amp;/g, '&');
}

function extractXmlTagRuns(xml: string, tagNameRegex: RegExp): string[] {
  const runs: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = tagNameRegex.exec(xml)) !== null) {
    const clean = decodeXmlEntities(match[1] ?? '')
      .replace(/\s+/g, ' ')
      .trim();
    if (clean) {
      runs.push(clean);
    }
  }
  return runs;
}

export async function extractTextFromDocxBuffer(
  buffer: ArrayBuffer | Uint8Array
): Promise<{ text: string; paragraphCount: number }> {
  const zip = await JSZip.loadAsync(buffer);
  const docFile = zip.file('word/document.xml');
  if (!docFile) {
    throw new Error('Isi dokumen Word (.docx) tidak ditemukan atau terenkripsi.');
  }

  const xml = await docFile.async('string');
  const paragraphs: string[] = [];
  const pRegex = /<w:p\b[^>]*>([\s\S]*?)<\/w:p>/g;
  let pMatch: RegExpExecArray | null;

  while ((pMatch = pRegex.exec(xml)) !== null) {
    const block = pMatch[1] ?? '';
    const runs = extractXmlTagRuns(block, /<w:t\b[^>]*>([\s\S]*?)<\/w:t>/g);
    if (runs.length > 0) {
      paragraphs.push(runs.join(' '));
    }
  }

  if (paragraphs.length === 0) {
    const fallbackRuns = extractXmlTagRuns(xml, /<w:t\b[^>]*>([\s\S]*?)<\/w:t>/g);
    if (fallbackRuns.length > 0) {
      paragraphs.push(fallbackRuns.join(' '));
    }
  }

  return {
    text: paragraphs.join('\n\n').slice(0, MAX_EXTRACTED_CHARS),
    paragraphCount: paragraphs.length,
  };
}

export async function extractTextFromPptxBuffer(
  buffer: ArrayBuffer | Uint8Array
): Promise<{ text: string; slideCount: number }> {
  const zip = await JSZip.loadAsync(buffer);
  const slidePaths = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
    .sort((a, b) => {
      const numA = Number.parseInt(a.match(/slide(\d+)\.xml/i)?.[1] ?? '0', 10);
      const numB = Number.parseInt(b.match(/slide(\d+)\.xml/i)?.[1] ?? '0', 10);
      return numA - numB;
    });

  if (slidePaths.length === 0) {
    throw new Error('Slide PowerPoint (.pptx) tidak ditemukan atau file rusak.');
  }

  const blocks: string[] = [];

  for (let i = 0; i < slidePaths.length; i += 1) {
    const slidePath = slidePaths[i];
    const slideNum = slidePath.match(/slide(\d+)\.xml/i)?.[1] ?? String(i + 1);
    const slideXml = await zip.file(slidePath)!.async('string');
    const slideTexts = extractXmlTagRuns(
      slideXml,
      /<a:t\b[^>]*>([\s\S]*?)<\/a:t>/g
    );

    const notesPath = `ppt/notesSlides/notesSlide${slideNum}.xml`;
    const notesEntry = zip.file(notesPath);
    let noteLines: string[] = [];
    if (notesEntry) {
      const notesXml = await notesEntry.async('string');
      noteLines = extractXmlTagRuns(
        notesXml,
        /<a:t\b[^>]*>([\s\S]*?)<\/a:t>/g
      ).filter((t) => !/^\d+$/.test(t));
    }

    const parts: string[] = [];
    if (slideTexts.length > 0) {
      parts.push(slideTexts.join('\n'));
    }
    if (noteLines.length > 0) {
      parts.push(`Catatan pembicara: ${noteLines.join(' ')}`);
    }

    if (parts.length > 0) {
      blocks.push(`[Slide ${slideNum}]\n${parts.join('\n')}`);
    }
  }

  return {
    text: blocks.join('\n\n').slice(0, MAX_EXTRACTED_CHARS),
    slideCount: slidePaths.length,
  };
}

export async function extractTextFromXlsxBuffer(
  buffer: ArrayBuffer | Uint8Array
): Promise<{ text: string; sheetCount: number }> {
  const zip = await JSZip.loadAsync(buffer);

  // Parse sharedStrings.xml if present
  const sharedStrings: string[] = [];
  const sharedFile = zip.file('xl/sharedStrings.xml');
  if (sharedFile) {
    const sharedXml = await sharedFile.async('string');
    const siRegex = /<si\b[^>]*>([\s\S]*?)<\/si>/g;
    let siMatch: RegExpExecArray | null;
    while ((siMatch = siRegex.exec(sharedXml)) !== null) {
      const runs = extractXmlTagRuns(
        siMatch[1] ?? '',
        /<t\b[^>]*>([\s\S]*?)<\/t>/g
      );
      sharedStrings.push(runs.join(''));
    }
  }

  const sheetPaths = Object.keys(zip.files)
    .filter((name) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(name))
    .sort((a, b) => {
      const numA = Number.parseInt(a.match(/sheet(\d+)\.xml/i)?.[1] ?? '0', 10);
      const numB = Number.parseInt(b.match(/sheet(\d+)\.xml/i)?.[1] ?? '0', 10);
      return numA - numB;
    });

  if (sheetPaths.length === 0) {
    throw new Error('Sheet Excel (.xlsx) tidak ditemukan atau file rusak.');
  }

  const sheetOutputs: string[] = [];

  for (let i = 0; i < sheetPaths.length; i += 1) {
    const sheetXml = await zip.file(sheetPaths[i])!.async('string');
    const rows: string[] = [];
    const rowRegex = /<row\b[^>]*>([\s\S]*?)<\/row>/g;
    let rowMatch: RegExpExecArray | null;

    while ((rowMatch = rowRegex.exec(sheetXml)) !== null) {
      const cells: string[] = [];
      const cellRegex = /<c\b([^>]*)>([\s\S]*?)<\/c>/g;
      let cellMatch: RegExpExecArray | null;

      while ((cellMatch = cellRegex.exec(rowMatch[1] ?? '')) !== null) {
        const attrs = cellMatch[1] ?? '';
        const body = cellMatch[2] ?? '';
        const typeMatch = attrs.match(/\bt="([^"]+)"/);
        const cellType = typeMatch?.[1] ?? '';

        let cellVal = '';
        if (cellType === 'inlineStr') {
          const runs = extractXmlTagRuns(body, /<t\b[^>]*>([\s\S]*?)<\/t>/g);
          cellVal = runs.join(' ');
        } else {
          const vMatch = body.match(/<v\b[^>]*>([\s\S]*?)<\/v>/);
          const rawVal = decodeXmlEntities(vMatch?.[1] ?? '').trim();
          if (cellType === 's') {
            const idx = Number.parseInt(rawVal, 10);
            cellVal = Number.isFinite(idx) ? (sharedStrings[idx] ?? rawVal) : rawVal;
          } else {
            cellVal = rawVal;
          }
        }

        if (cellVal.trim()) {
          cells.push(cellVal.trim());
        }
      }

      if (cells.length > 0) {
        rows.push(cells.join(' | '));
      }
      if (rows.length >= 250) break;
    }

    if (rows.length > 0) {
      sheetOutputs.push(`[Sheet ${i + 1}]\n${rows.join('\n')}`);
    }
  }

  return {
    text: sheetOutputs.join('\n\n').slice(0, MAX_EXTRACTED_CHARS),
    sheetCount: sheetPaths.length,
  };
}

export function detectAttachmentKind(file: {
  name: string;
  size: number;
  type: string;
}): { ok: boolean; kind?: AttachmentKind; error?: string } {
  const lower = file.name.toLowerCase();
  const maxBytes = 12 * 1024 * 1024; // 12 MB
  if (file.size > maxBytes) {
    return {
      ok: false,
      error: 'Ukuran file maksimal 12 MB supaya proses membacanya tetap cepat ya.',
    };
  }

  if (lower.endsWith('.txt') || file.type === 'text/plain') {
    return { ok: true, kind: 'txt' };
  }
  if (lower.endsWith('.csv') || file.type === 'text/csv') {
    return { ok: true, kind: 'csv' };
  }
  if (lower.endsWith('.pdf') || file.type === 'application/pdf') {
    return { ok: true, kind: 'pdf' };
  }
  if (
    lower.endsWith('.pptx') ||
    file.type ===
      'application/vnd.openxmlformats-officedocument.presentationml.presentation'
  ) {
    return { ok: true, kind: 'pptx' };
  }
  if (
    lower.endsWith('.docx') ||
    file.type ===
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    return { ok: true, kind: 'docx' };
  }
  if (
    lower.endsWith('.xlsx') ||
    file.type ===
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ) {
    return { ok: true, kind: 'xlsx' };
  }

  if (lower.endsWith('.doc') || lower.endsWith('.ppt') || lower.endsWith('.xls')) {
    return {
      ok: false,
      error:
        'Format Office lama (.doc, .ppt, .xls) belum bisa dibaca langsung. Coba "Save As" menjadi .docx, .pptx, atau .xlsx dulu ya.',
    };
  }

  return {
    ok: false,
    error:
      'Format file yang didukung: .pdf, .pptx, .docx, .xlsx, .csv, atau .txt ya.',
  };
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export async function parseStudyDocumentFile(
  file: File
): Promise<NoteAttachment> {
  const check = detectAttachmentKind({
    name: file.name,
    size: file.size,
    type: file.type,
  });

  if (!check.ok || !check.kind) {
    throw new Error(check.error ?? 'File belum bisa dibaca.');
  }

  if (check.kind === 'txt' || check.kind === 'csv') {
    const raw = (await file.text()).trim();
    if (!raw) {
      throw new Error(`File ${file.name} tampak kosong. Coba pilih file lain ya.`);
    }
    const textContent =
      check.kind === 'csv'
        ? `[Data Tabel CSV: ${file.name}]\n${raw.slice(0, MAX_EXTRACTED_CHARS)}`
        : raw.slice(0, MAX_EXTRACTED_CHARS);
    return {
      fileName: file.name,
      mimeType: file.type || (check.kind === 'csv' ? 'text/csv' : 'text/plain'),
      kind: check.kind,
      summaryLabel: `${Math.max(1, textContent.split('\n').length)} baris`,
      textContent,
    };
  }

  const buf = await file.arrayBuffer();

  if (check.kind === 'pdf') {
    if (buf.byteLength === 0) {
      throw new Error('File PDF tampak kosong.');
    }
    return {
      fileName: file.name,
      mimeType: 'application/pdf',
      kind: 'pdf',
      summaryLabel: 'PDF siap dirangkum',
      base64Data: arrayBufferToBase64(buf),
    };
  }

  if (check.kind === 'pptx') {
    const { text, slideCount } = await extractTextFromPptxBuffer(buf);
    if (!text.trim()) {
      throw new Error(
        'Tidak ditemukan teks di dalam slide PowerPoint ini (mungkin seluruhnya gambar). Coba ekspor ke PDF atau tambahkan catatan teks ya.'
      );
    }
    return {
      fileName: file.name,
      mimeType:
        'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      kind: 'pptx',
      summaryLabel: `${slideCount} slide`,
      textContent: `[Materi Slide PowerPoint: ${file.name}]\n${text}`,
    };
  }

  if (check.kind === 'docx') {
    const { text, paragraphCount } = await extractTextFromDocxBuffer(buf);
    if (!text.trim()) {
      throw new Error('Dokumen Word (.docx) ini tidak berisi teks yang bisa dibaca.');
    }
    return {
      fileName: file.name,
      mimeType:
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      kind: 'docx',
      summaryLabel: `${paragraphCount} paragraf`,
      textContent: `[Materi Dokumen Word: ${file.name}]\n${text}`,
    };
  }

  // xlsx
  const { text, sheetCount } = await extractTextFromXlsxBuffer(buf);
  if (!text.trim()) {
    throw new Error('File Excel (.xlsx) ini tidak berisi data sel yang bisa dibaca.');
  }
  return {
    fileName: file.name,
    mimeType:
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    kind: 'xlsx',
    summaryLabel: `${sheetCount} sheet`,
    textContent: `[Data Spreadsheet Excel: ${file.name}]\n${text}`,
  };
}
