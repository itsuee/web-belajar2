import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractAndParseJson,
  normalizeLensSolution,
  normalizeStudyPackage,
  normalizeWorkedExamples,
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

test('normalizeStudyPackage fills missing optional fields and synthesizes examPrediction safely', () => {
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
  assert.ok(normalized.examPrediction && normalized.examPrediction.kisiKisi.length > 0);
  assert.ok(normalized.examPrediction && normalized.examPrediction.commonTraps.length > 0);
  assert.ok(normalized.examPrediction && normalized.examPrediction.predictedQuestions.length > 0);
  assert.ok(normalized.visualAnimation && normalized.visualAnimation.nodes.length >= 3);
  assert.ok(normalized.visualAnimation && normalized.visualAnimation.steps.length >= 2);
  assert.ok(normalized.visualAnalogy && normalized.visualAnalogy.callouts.length > 0);
  assert.deepEqual(normalized.references, []);
  assert.deepEqual(normalized.examKeyPoints, []);
  assert.deepEqual(normalized.flashcards, []);
  assert.deepEqual(normalized.quiz, []);

  assert.equal(normalizeStudyPackage({ title: 'Kosong', sections: [] }), null);
});

test('normalizeWorkedExamples cleans KaTeX formulas, steps, and tiers', () => {
  const examples = normalizeWorkedExamples([
    {
      tier: 'Level Ujian',
      title: 'Gaya Gesek pada Balok',
      problem: 'Balok 5 kg ditarik gaya 30 N dengan gaya gesek 5 N. Hitung percepatan!',
      givenAndAsked: {
        given: ['$m = 5\\text{ kg}$', '$F = 30\\text{ N}$', '$f = 5\\text{ N}$'],
        asked: 'Percepatan ($a$)',
      },
      formulaConcept: {
        formulaLatex: '$$\\Sigma F = m \\cdot a$$',
        symbolMeanings: '$m$ massa, $a$ percepatan',
      },
      steps: [
        {
          stepNumber: 1,
          expression: '$$\\Sigma F = 30 - 5 = 25\\text{ N}$$',
          why: 'Kurangi gaya dorong dengan gaya gesek yang berlawanan.',
        },
        {
          stepNumber: 2,
          expression: '$$a = \\frac{25}{5} = 5\\text{ m/s}^2$$',
          why: 'Bagi resultan gaya dengan massa balok.',
        },
      ],
      finalAnswer: '$a = 5\\text{ m/s}^2$',
    },
  ]);

  assert.equal(examples.length, 1);
  assert.equal(examples[0].tier, 'Level Ujian');
  assert.equal(examples[0].steps.length, 2);
  assert.ok(examples[0].steps[1].expression.includes('\\frac{25}{5}'));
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

test('extractAndParseJson and normalizeLensSolution recover single-backslash LaTeX in Hess law responses', () => {
  const rawModelOutput = `{
    "subjectTag": "Kimia · Hukum Hess",
    "recognizedQuestion": "Tentukan $\\Delta H$ reaksi $C_{(s)} + \\frac{1}{2}O_{2(g)} \\rightarrow CO_{(g)}$",
    "finalAnswer": "$\\Delta H = -110,5\\text{ kJ}$",
    "bigPictureLogic": "Kita balik reaksi kedua.",
    "steps": [
      {
        "id": "step-1",
        "stepTitle": "Hitung $\\Delta H$ akhirnya",
        "formulaOrWork": "$$CO_{2(g)} \\rightarrow CO_{(g)} + \\frac{1}{2}O_{2(g)}$$",
        "whyThisStep": "Karena $CO$ berada di kanan panah."
      }
    ],
    "everydayAnalogy": "Ibarat membalik rute jalan.",
    "commonMistake": "Lupa membalik tanda $\\Delta H$.",
    "studyTopicSuggestion": "Termokimia Hukum Hess"
  }`;

  const parsed = extractAndParseJson<Record<string, unknown>>(rawModelOutput, 'lens');
  const lens = normalizeLensSolution(parsed);

  assert.ok(lens);
  assert.ok(lens.recognizedQuestion.includes('\\frac{1}{2}'));
  assert.ok(lens.recognizedQuestion.includes('\\rightarrow'));
  assert.ok(lens.finalAnswer.includes('\\Delta H'));
  assert.ok(lens.steps[0].formulaOrWork?.includes('\\frac{1}{2}'));
  assert.ok(!lens.recognizedQuestion.includes('\u000c'));
  assert.ok(!lens.recognizedQuestion.includes('\u000d'));
});
