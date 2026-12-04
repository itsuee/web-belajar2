import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import {
  decodeXmlEntities,
  detectAttachmentKind,
  extractTextFromDocxBuffer,
  extractTextFromPptxBuffer,
  extractTextFromXlsxBuffer,
  parseYouTubeUrlStrict,
} from './documentParser.ts';

test('parseYouTubeUrlStrict extracts valid 11-char IDs and rejects non-YouTube hosts', () => {
  const watch = parseYouTubeUrlStrict('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s');
  assert.equal(watch.ok, true);
  if (watch.ok) {
    assert.equal(watch.videoId, 'dQw4w9WgXcQ');
    assert.equal(watch.canonicalUrl, 'https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  }

  const shortLink = parseYouTubeUrlStrict('youtu.be/abcDEF_1234');
  assert.equal(shortLink.ok, true);
  if (shortLink.ok) {
    assert.equal(shortLink.videoId, 'abcDEF_1234');
  }

  const shorts = parseYouTubeUrlStrict('https://youtube.com/shorts/9bZkp7q19f0?feature=share');
  assert.equal(shorts.ok, true);
  if (shorts.ok) {
    assert.equal(shorts.videoId, '9bZkp7q19f0');
  }

  const badHost = parseYouTubeUrlStrict('https://127.0.0.1/watch?v=dQw4w9WgXcQ');
  assert.equal(badHost.ok, false);

  const ssrfHost = parseYouTubeUrlStrict('https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ');
  assert.equal(ssrfHost.ok, false);

  const badProto = parseYouTubeUrlStrict('file:///etc/passwd');
  assert.equal(badProto.ok, false);
});

test('decodeXmlEntities decodes standard XML entities safely', () => {
  assert.equal(
    decodeXmlEntities('A &amp; B &lt; C &gt; D &quot;ok&quot; &#39;hi&#39;'),
    'A & B < C > D "ok" \'hi\''
  );
});

test('extractTextFromPptxBuffer sorts slides numerically and includes speaker notes', async () => {
  const zip = new JSZip();
  zip.file(
    'ppt/slides/slide2.xml',
    '<p:sld><a:t>Slide Kedua</a:t><a:t>Isi dua</a:t></p:sld>'
  );
  zip.file(
    'ppt/slides/slide1.xml',
    '<p:sld><a:t>Judul Bab 1</a:t></p:sld>'
  );
  zip.file(
    'ppt/notesSlides/notesSlide1.xml',
    '<p:notes><a:t>Catatan dosen penting &amp; wajib</a:t></p:notes>'
  );

  const buf = await zip.generateAsync({ type: 'uint8array' });
  const result = await extractTextFromPptxBuffer(buf);
  assert.equal(result.slideCount, 2);
  assert.ok(result.text.indexOf('[Slide 1]') < result.text.indexOf('[Slide 2]'));
  assert.ok(result.text.includes('Catatan pembicara: Catatan dosen penting & wajib'));
});

test('extractTextFromDocxBuffer extracts paragraphs cleanly', async () => {
  const zip = new JSZip();
  zip.file(
    'word/document.xml',
    '<w:document><w:body><w:p><w:r><w:t>Paragraf</w:t></w:r><w:r><w:t>satu</w:t></w:r></w:p><w:p><w:r><w:t>Paragraf dua</w:t></w:r></w:p></w:body></w:document>'
  );

  const buf = await zip.generateAsync({ type: 'uint8array' });
  const result = await extractTextFromDocxBuffer(buf);
  assert.equal(result.paragraphCount, 2);
  assert.equal(result.text, 'Paragraf satu\n\nParagraf dua');
});

test('extractTextFromXlsxBuffer resolves sharedStrings and inlineStr cells', async () => {
  const zip = new JSZip();
  zip.file(
    'xl/sharedStrings.xml',
    '<sst><si><t>Aset</t></si><si><t>Liabilitas</t></si></sst>'
  );
  zip.file(
    'xl/worksheets/sheet1.xml',
    '<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c></row><row r="2"><c r="A2"><v>500000</v></c><c r="B2" t="inlineStr"><is><t>Lancar</t></is></c></row></sheetData></worksheet>'
  );

  const buf = await zip.generateAsync({ type: 'uint8array' });
  const result = await extractTextFromXlsxBuffer(buf);
  assert.equal(result.sheetCount, 1);
  assert.ok(result.text.includes('Aset | Liabilitas'));
  assert.ok(result.text.includes('500000 | Lancar'));
});

test('detectAttachmentKind supports pdf, pptx, docx, xlsx, csv, txt and guides legacy files', () => {
  assert.deepEqual(
    detectAttachmentKind({ name: 'slide.pptx', size: 1024, type: '' }),
    { ok: true, kind: 'pptx' }
  );
  assert.deepEqual(
    detectAttachmentKind({ name: 'makalah.docx', size: 1024, type: '' }),
    { ok: true, kind: 'docx' }
  );
  assert.deepEqual(
    detectAttachmentKind({ name: 'neraca.xlsx', size: 1024, type: '' }),
    { ok: true, kind: 'xlsx' }
  );
  const legacy = detectAttachmentKind({ name: 'lama.doc', size: 1024, type: '' });
  assert.equal(legacy.ok, false);
  assert.ok(legacy.error?.includes('.docx'));
});
