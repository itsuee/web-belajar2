export interface UserStudyProfile {
  name: string;
  examDate: string; // YYYY-MM-DD
}

export interface StudyReferenceSource {
  id: string;
  sourceType: 'Buku' | 'Jurnal' | 'Majalah' | 'Referensi Lain' | string;
  title: string;
  authorOrPublisher: string;
  insight: string;
}

export interface StudyOverview {
  bigPicture: string;
  learningGoals: string[];
  prerequisiteHint?: string;
}

export interface StudyNoteItem {
  id: string;
  label: string;
  content: string;
  highlight?: string;
}

export interface MindmapSubNode {
  id: string;
  label: string;
  detail: string;
}

export interface MindmapBranch {
  id: string;
  title: string;
  relationLabel: string;
  summary: string;
  subNodes: MindmapSubNode[];
}

export interface MindmapData {
  centerLabel: string;
  centerSummary: string;
  branches: MindmapBranch[];
}

export interface LessonSection {
  id: string;
  heading: string;
  paragraphs: string[];
  analogy?: string;
  keyTakeaway?: string;
}

export interface FlashcardItem {
  id: string;
  front: string;
  back: string;
  hint?: string;
}

export type QuizQuestionType = 'mcq' | 'short';

export interface QuizQuestion {
  id: string;
  type: QuizQuestionType;
  question: string;
  options?: string[];
  correctIndex?: number;
  sampleAnswer?: string;
  explanation: string;
}

export interface StudyPackage {
  topic: string;
  focus?: string;
  title: string;
  subjectContext: string;
  introWarm: string;
  overview?: StudyOverview;
  studyNotes?: StudyNoteItem[];
  mindmap?: MindmapData;
  references?: StudyReferenceSource[];
  sections: LessonSection[];
  examKeyPoints: string[];
  flashcards: FlashcardItem[];
  quiz: QuizQuestion[];
}

export interface FlashcardDeckState {
  allCards: FlashcardItem[];
  queue: FlashcardItem[];
  masteredIds: string[];
  reviewedIds: string[];
  requeuedCount: number;
}

export type PomodoroPhase = 'focus' | 'rest';

export type StudyMood = 'semangat' | 'agak_capek' | 'pelan_aja';

export type StudyBuddyMode = 'focus' | 'rest' | 'celebrate';

export interface RecentStudyTopic {
  id: string;
  topic: string;
  title: string;
  focus?: string;
  subjectContext?: string;
  updatedAt: number;
  isSample?: boolean;
}

export type StudyTab = 'materi' | 'mindmap' | 'flashcards' | 'quiz' | 'chat';

export type AttachmentKind = 'txt' | 'pdf' | 'pptx' | 'docx' | 'xlsx' | 'csv';

export interface NoteAttachment {
  fileName: string;
  mimeType: string;
  kind?: AttachmentKind;
  summaryLabel?: string;
  textContent?: string;
  base64Data?: string;
}

export interface YouTubeSourceInfo {
  url: string;
  videoId: string;
  title: string;
  authorName?: string;
  transcriptExcerpt: string;
  hasTranscript: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  suggestions?: string[];
}

export type InputWorkspaceMode = 'materi' | 'lensa' | 'chat';

export interface LensImageAttachment {
  fileName: string;
  mimeType: string;
  base64Data: string;
  previewDataUrl: string;
}

export interface LensStep {
  id: string;
  stepTitle: string;
  formulaOrWork?: string;
  whyThisStep: string;
}

export interface LensSolution {
  subjectTag: string;
  recognizedQuestion: string;
  finalAnswer: string;
  bigPictureLogic: string;
  steps: LensStep[];
  everydayAnalogy: string;
  commonMistake: string;
  studyTopicSuggestion: string;
  imagePreviewUrl?: string;
}
