import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addRecentStudyTopic,
  buildMoodPedagogyInstruction,
  calculateDaysUntilExam,
  calculateQuizScore,
  createFlashcardDeckState,
  FOCUS_DURATION_SECONDS,
  formatExamCountdown,
  formatTimerClock,
  getDefaultAutostartProfile,
  getFlashcardProgressPercent,
  getNextPomodoroPhase,
  lockMcqSelection,
  markFlashcardDoubtful,
  markFlashcardMastered,
  MAX_RECENT_STUDY_TOPICS,
  parseRecentStudyTopics,
  parseStudyMood,
  parseStudyProfile,
  REST_DURATION_SECONDS,
  safeGetStorageItem,
  safeSetStorageItem,
  validateAttachmentFile,
} from './studyLogic';

test('calculateDaysUntilExam calculates exact days and handles invalid dates', () => {
  const today = new Date(2026, 11, 3, 18, 45); // Dec 3, 2026
  assert.equal(calculateDaysUntilExam('2026-12-03', today), 0);
  assert.equal(calculateDaysUntilExam('2026-12-17', today), 14);
  assert.equal(calculateDaysUntilExam('2026-12-01', today), -2);
  assert.equal(calculateDaysUntilExam('invalid-date', today), null);
  assert.equal(calculateDaysUntilExam('2026-02-30', today), null);
});

test('formatExamCountdown produces natural Indonesian copy', () => {
  assert.equal(
    formatExamCountdown(0, '2026-12-03'),
    'Hari ujian hari ini · 3 Desember 2026'
  );
  assert.equal(
    formatExamCountdown(5, '2026-12-08'),
    'H-5 menuju ujian · 8 Desember 2026'
  );
  assert.equal(formatExamCountdown(null), 'Jadwal ujian belum diatur');
});

test('parseStudyProfile validates localStorage JSON safely', () => {
  assert.deepEqual(
    parseStudyProfile(JSON.stringify({ name: '  Nadia  ', examDate: '2026-12-20' })),
    { name: 'Nadia', examDate: '2026-12-20' }
  );
  assert.equal(parseStudyProfile('{"name":"","examDate":"2026-12-20"}'), null);
  assert.equal(parseStudyProfile('not-json'), null);
  const auto = getDefaultAutostartProfile(new Date(2026, 11, 3));
  assert.equal(auto.name, 'Nadia');
  assert.equal(auto.examDate, '2026-12-17');
});

test('flashcard active recall queue re-queues doubtful cards and tracks mastery', () => {
  const cards = [
    { id: 'c1', front: 'Q1', back: 'A1' },
    { id: 'c2', front: 'Q2', back: 'A2' },
    { id: 'c3', front: 'Q3', back: 'A3' },
  ];
  let deck = createFlashcardDeckState(cards);
  assert.equal(getFlashcardProgressPercent(deck), 0);

  // Mark c1 as doubtful -> moves 2 positions ahead (after c2 and c3)
  deck = markFlashcardDoubtful(deck);
  assert.equal(deck.requeuedCount, 1);
  assert.deepEqual(
    deck.queue.map((c) => c.id),
    ['c2', 'c3', 'c1']
  );
  assert.equal(getFlashcardProgressPercent(deck), 0);

  // Mark c2 mastered
  deck = markFlashcardMastered(deck);
  assert.deepEqual(deck.masteredIds, ['c2']);
  assert.equal(getFlashcardProgressPercent(deck), 33);

  // Mark c3 and c1 mastered
  deck = markFlashcardMastered(deck);
  deck = markFlashcardMastered(deck);
  assert.equal(deck.queue.length, 0);
  assert.equal(getFlashcardProgressPercent(deck), 100);
});

test('Pomodoro timer clock and phase transitions work cleanly', () => {
  assert.equal(formatTimerClock(1500), '25:00');
  assert.equal(formatTimerClock(65), '01:05');
  assert.equal(formatTimerClock(-4), '00:00');

  const toRest = getNextPomodoroPhase('focus');
  assert.equal(toRest.phase, 'rest');
  assert.equal(toRest.seconds, REST_DURATION_SECONDS);
  assert.ok(toRest.reminderText.includes('Minum air putih'));

  const toFocus = getNextPomodoroPhase('rest');
  assert.equal(toFocus.phase, 'focus');
  assert.equal(toFocus.seconds, FOCUS_DURATION_SECONDS);
});

test('validateAttachmentFile accepts .txt and .pdf under 8MB and rejects others', () => {
  assert.deepEqual(
    validateAttachmentFile({ name: 'catatan.txt', size: 1200, type: 'text/plain' }),
    { ok: true, kind: 'txt' }
  );
  assert.deepEqual(
    validateAttachmentFile({ name: 'modul.pdf', size: 500000, type: 'application/pdf' }),
    { ok: true, kind: 'pdf' }
  );
  const badExt = validateAttachmentFile({
    name: 'foto.png',
    size: 1000,
    type: 'image/png',
  });
  assert.equal(badExt.ok, false);
  const tooBig = validateAttachmentFile({
    name: 'besar.pdf',
    size: 14 * 1024 * 1024,
    type: 'application/pdf',
  });
  assert.equal(tooBig.ok, false);
});

test('calculateQuizScore outputs 100 when all 25 questions are answered correctly', () => {
  const questions = Array.from({ length: 25 }, (_, i) => ({
    id: `q-${i + 1}`,
    type: 'mcq' as const,
    question: `Soal ${i + 1}`,
    options: ['A', 'B', 'C', 'D'],
    correctIndex: i % 4,
    explanation: 'Penjelasan',
  }));

  const perfectSelections: Record<string, number> = {};
  for (const q of questions) {
    perfectSelections[q.id] = q.correctIndex;
  }

  const perfect = calculateQuizScore({
    questions,
    mcqSelections: perfectSelections,
  });
  assert.equal(perfect.totalQuestions, 25);
  assert.equal(perfect.answeredCount, 25);
  assert.equal(perfect.correctCount, 25);
  assert.equal(perfect.wrongCount, 0);
  assert.equal(perfect.scoreOutOf100, 100);
  assert.equal(perfect.isComplete, true);
  assert.equal(perfect.isPerfect, true);

  const partialSelections = { ...perfectSelections, 'q-1': (questions[0].correctIndex + 1) % 4 };
  const partial = calculateQuizScore({
    questions,
    mcqSelections: partialSelections,
  });
  assert.equal(partial.correctCount, 24);
  assert.equal(partial.wrongCount, 1);
  assert.equal(partial.scoreOutOf100, 96);
  assert.equal(partial.isComplete, true);
  assert.equal(partial.isPerfect, false);

  // Test immutable MCQ locking whether right or wrong
  let selections: Record<string, number> = {};
  selections = lockMcqSelection(selections, 'q-1', 2);
  assert.equal(selections['q-1'], 2);
  const afterAttemptChange = lockMcqSelection(selections, 'q-1', 0);
  assert.equal(afterAttemptChange['q-1'], 2);
  assert.equal(afterAttemptChange, selections);
});

test('safeGetStorageItem and safeSetStorageItem handle throwing or missing storage gracefully', () => {
  const originalDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get() {
      throw new Error('SecurityError: storage blocked');
    },
  });

  try {
    assert.equal(safeGetStorageItem('any-key'), null);
    assert.equal(safeSetStorageItem('any-key', 'value'), false);
  } finally {
    if (originalDescriptor) {
      Object.defineProperty(globalThis, 'localStorage', originalDescriptor);
    } else {
      delete (globalThis as { localStorage?: unknown }).localStorage;
    }
  }
});

test('parseStudyMood and buildMoodPedagogyInstruction tailor guidance cleanly', () => {
  assert.equal(parseStudyMood('agak_capek'), 'agak_capek');
  assert.equal(parseStudyMood('pelan_aja'), 'pelan_aja');
  assert.equal(parseStudyMood('unknown'), 'semangat');

  const tiredPrompt = buildMoodPedagogyInstruction('agak_capek');
  const slowPrompt = buildMoodPedagogyInstruction('pelan_aja');
  assert.ok(tiredPrompt.includes('Agak Capek') && tiredPrompt.includes('ekstra lembut'));
  assert.ok(slowPrompt.includes('Pelan-pelan aja') && slowPrompt.includes('fondasi paling dasar'));
});

test('addRecentStudyTopic and parseRecentStudyTopics deduplicate, preserve focus, and cap entries', () => {
  let list = parseRecentStudyTopics(null);
  assert.equal(list.length, 0);

  for (let i = 1; i <= MAX_RECENT_STUDY_TOPICS + 2; i += 1) {
    list = addRecentStudyTopic(
      list,
      { topic: `Topik ${i}`, title: `Judul ${i}`, focus: `Fokus ${i}` },
      1000 + i
    );
  }
  assert.equal(list.length, MAX_RECENT_STUDY_TOPICS);
  assert.equal(list[0].topic, `Topik ${MAX_RECENT_STUDY_TOPICS + 2}`);

  // Re-adding an earlier topic moves it to front without duplicating
  list = addRecentStudyTopic(
    list,
    { topic: 'topik 5', title: 'Judul 5 Baru', focus: 'fokus 5' },
    5000
  );
  assert.equal(list.length, MAX_RECENT_STUDY_TOPICS);
  assert.equal(list[0].title, 'Judul 5 Baru');

  const roundTrip = parseRecentStudyTopics(JSON.stringify(list));
  assert.equal(roundTrip.length, MAX_RECENT_STUDY_TOPICS);
  assert.equal(roundTrip[0].title, 'Judul 5 Baru');

  const withStarterSample = [
    {
      id: 'starter-sel',
      topic: 'Biologi Campbell Bab Sel',
      title: 'Sel & Organel',
      updatedAt: 1,
      isSample: true,
    },
    {
      id: 'starter-newton',
      topic: 'Fisika Dasar',
      title: 'Hukum Newton',
      updatedAt: 2,
    },
  ];
  const updatedSampleList = addRecentStudyTopic(
    withStarterSample,
    {
      topic: 'Biologi Campbell Bab Sel: Struktur, Organel, & Komunikasi Sel',
      title: 'Mengenal Sel dan Organelnya Secara Mendalam',
      isSample: true,
    },
    9000
  );
  assert.equal(updatedSampleList.length, 2);
  assert.equal(updatedSampleList.filter((item) => item.isSample).length, 1);
  assert.equal(
    updatedSampleList[0].title,
    'Mengenal Sel dan Organelnya Secara Mendalam'
  );
});
