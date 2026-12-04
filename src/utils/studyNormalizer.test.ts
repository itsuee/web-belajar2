import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractAndParseJson,
  normalizeLensSolution,
  normalizeStudyPackage,
} from './studyNormalizer.ts';

test('extractAndParseJson handles markdown fences, surrounding prose, and trailing commas', () => {
  const messy = `Berikut hasil JSON-nya:\n\`\`\`json\n{"title": "Sel", "items": [1, 2,],}\n\`\`\`\nSemoga membantu!`;
  const parsed = extractAndParseJson<{ title: string; items: number[] }>(
    messy,
    'gagal'
  );
  assert.equal(parsed.title, 'Sel');
  assert.deepEqual(parsed.items, [1, 2]);

  assert.throws(
    () => extractAndParseJson('   ', 'kosong'),
    /EMPTY_MODEL_RESPONSE/
  );
  assert.throws(
    () => extractAndParseJson('bukan json sama sekali', 'rusak'),
    /MALFORMED_JSON_RESPONSE/
  );
});

test('normalizeStudyPackage fills missing optional fields and prevents undefined array crashes', () => {
  const normalized = normalizeStudyPackage(
    {
      title: 'Hukum Termodinamika',
      sections: [
        {
          heading: '1. Konsep Energi',
          paragraphs: 'Paragraf satu.\n\nParagraf dua.',
        },
      ],
    },
    { topic: 'Termodinamika' }
  );

  assert.ok(normalized);
  assert.equal(normalized.topic, 'Termodinamika');
  assert.deepEqual(normalized.sections[0].paragraphs, [
    'Paragraf satu.',
    'Paragraf dua.',
  ]);
  assert.ok(normalized.overview && normalized.overview.bigPicture.length > 0);
  assert.ok(normalized.studyNotes && normalized.studyNotes.length > 0);
  assert.ok(normalized.mindmap && normalized.mindmap.branches.length > 0);
  assert.deepEqual(normalized.references, []);
  assert.deepEqual(normalized.examKeyPoints, []);
  assert.deepEqual(normalized.flashcards, []);
  assert.deepEqual(normalized.quiz, []);

  assert.equal(normalizeStudyPackage({ title: 'Kosong', sections: [] }), null);
});

test('normalizeLensSolution ensures safe step fields and rejects incomplete lens payloads', () => {
  const lens = normalizeLensSolution({
    finalAnswer: '$x = 5$',
    steps: [{ formulaOrWork: '2x = 10', whyThisStep: 'Bagi kedua ruas dengan 2.' }],
  });

  assert.ok(lens);
  assert.equal(lens.steps[0].id, 'step-1');
  assert.equal(lens.steps[0].stepTitle, 'Langkah 1');
  assert.ok(lens.bigPictureLogic.length > 0);

  assert.equal(normalizeLensSolution({ finalAnswer: '$x = 5$', steps: [] }), null);
});
