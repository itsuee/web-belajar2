import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type DragEvent,
  type FormEvent,
  type ReactNode,
} from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BookOpen,
  Camera,
  ChevronDown,
  FileText,
  Image as ImageIcon,
  Link2,
  MessageCircle,
  ScanLine,
  Search,
  Upload,
  X,
} from 'lucide-react';
import type {
  InputWorkspaceMode,
  LensImageAttachment,
  NoteAttachment,
  RecentStudyTopic,
  YouTubeSourceInfo,
} from '../types/study';
import {
  parseStudyDocumentFile,
  parseYouTubeUrlStrict,
} from '../utils/documentParser';
import { postStudyApi } from '../utils/apiClient';
import {
  prepareLensImageFromFile,
  validateLensImageFile,
} from '../utils/imagePrep';
import { CameraCaptureModal } from './CameraCaptureModal';

interface StudyInputPanelProps {
  mode: InputWorkspaceMode;
  onModeChange: (mode: InputWorkspaceMode) => void;
  isLoading: boolean;
  initialTopic?: string;
  initialFocus?: string;
  prefillSelection?: { topic: string; focus?: string; nonce: number } | null;
  onGenerate: (payload: {
    topic: string;
    focus?: string;
    notesText?: string;
    youtubeUrl?: string;
    youtubeTitle?: string;
    youtubeTranscript?: string;
    attachment?: NoteAttachment | null;
  }) => void;
  onSolveLens: (payload: {
    image: LensImageAttachment;
    extraQuestion?: string;
  }) => void;
  onLoadSamplePreview: () => void;
  onLoadSampleLens: () => void;
  hasActiveLesson: boolean;
  hasActiveLens: boolean;
  recentTopics?: RecentStudyTopic[];
  onSelectRecentTopic?: (entry: RecentStudyTopic) => void;
  chatSlot?: ReactNode;
}

const SUGGESTED_TOPICS: ReadonlyArray<{
  label: string;
  chipClass: string;
}> = [
  {
    label: 'Biologi Campbell Bab Sel',
    chipClass:
      'bg-[#F4E6E8] border-[#E5D6D3] text-[#2D2627] hover:border-[#B36274]/60',
  },
  {
    label: 'Fisika Dasar: Hukum Newton & Gaya Gesek',
    chipClass:
      'bg-[#E7EFEA] border-[#D1DFD7] text-[#2D2627] hover:border-[#5C7A6B]/60',
  },
  {
    label: 'Pengantar Akuntansi: Persamaan Dasar',
    chipClass:
      'bg-[#F5ECE2] border-[#E6D8C8] text-[#2D2627] hover:border-[#B36274]/60',
  },
  {
    label: 'Hukum Perdata: Perikatan & Kontrak',
    chipClass:
      'bg-[#EAEBF2] border-[#D6D8E4] text-[#2D2627] hover:border-[#B36274]/60',
  },
];

const STICKY_NOTE_TINTS = [
  { card: 'bg-[#F4E6E8] border-[#E5D6D3]', tape: 'bg-[#FFFDFB]/85 border-[#E5D6D3]' },
  { card: 'bg-[#E7EFEA] border-[#D1DFD7]', tape: 'bg-[#FFFDFB]/85 border-[#D1DFD7]' },
  { card: 'bg-[#F5ECE2] border-[#E6D8C8]', tape: 'bg-[#FFFDFB]/85 border-[#E6D8C8]' },
  { card: 'bg-[#EAEBF2] border-[#D6D8E4]', tape: 'bg-[#FFFDFB]/85 border-[#D6D8E4]' },
] as const;

const EASE_CALM = [0.22, 1, 0.36, 1] as const;

export function StudyInputPanel({
  mode,
  onModeChange,
  isLoading,
  initialTopic = '',
  initialFocus = '',
  prefillSelection = null,
  onGenerate,
  onSolveLens,
  onLoadSamplePreview,
  onLoadSampleLens,
  hasActiveLesson,
  hasActiveLens,
  recentTopics = [],
  onSelectRecentTopic,
  chatSlot,
}: StudyInputPanelProps) {
  const [topic, setTopic] = useState(initialTopic);
  const [focus, setFocus] = useState(initialFocus);
  const [showNotesPanel, setShowNotesPanel] = useState(false);
  const [notesText, setNotesText] = useState('');
  const [attachment, setAttachment] = useState<NoteAttachment | null>(null);
  const [isParsingFile, setIsParsingFile] = useState(false);

  // YouTube source states
  const [youtubeInput, setYoutubeInput] = useState('');
  const [youtubeInfo, setYoutubeInfo] = useState<YouTubeSourceInfo | null>(null);
  const [isFetchingYoutube, setIsFetchingYoutube] = useState(false);

  const [formError, setFormError] = useState<string | null>(null);

  // Lensa Soal states
  const [lensImage, setLensImage] = useState<LensImageAttachment | null>(null);
  const [lensExtraQuestion, setLensExtraQuestion] = useState('');
  const [lensError, setLensError] = useState<string | null>(null);
  const [isPreparingImage, setIsPreparingImage] = useState(false);
  const [isDraggingImage, setIsDraggingImage] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const lensFileInputRef = useRef<HTMLInputElement | null>(null);
  const topicInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!prefillSelection) return;
    setTopic(prefillSelection.topic);
    setFocus(prefillSelection.focus ?? '');
    setFormError(null);
    topicInputRef.current?.focus();
  }, [prefillSelection]);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFormError(null);
    setIsParsingFile(true);
    try {
      const parsedAttachment = await parseStudyDocumentFile(file);
      setAttachment(parsedAttachment);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'File belum berhasil dibaca.'
      );
    } finally {
      setIsParsingFile(false);
      e.target.value = '';
    }
  };

  const handleClearAttachment = () => {
    setAttachment(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleFetchYouTube = async () => {
    if (isFetchingYoutube || isLoading) return;
    const check = parseYouTubeUrlStrict(youtubeInput);
    if (!check.ok) {
      setFormError(check.error);
      return;
    }

    setFormError(null);
    setIsFetchingYoutube(true);
    try {
      const info = await postStudyApi<YouTubeSourceInfo>('/api/study/youtube', {
        url: check.canonicalUrl,
      });
      setYoutubeInfo(info);
      if (!topic.trim() && info.title) {
        setTopic(info.title);
      }
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'Gagal mengambil info video YouTube tersebut.'
      );
    } finally {
      setIsFetchingYoutube(false);
    }
  };

  const handleClearYoutube = () => {
    setYoutubeInfo(null);
    setYoutubeInput('');
  };

  const processLensFile = async (file: File) => {
    const check = validateLensImageFile({
      name: file.name,
      size: file.size,
      type: file.type,
    });
    if (!check.ok) {
      setLensError(check.error ?? 'Foto belum bisa dibaca.');
      return;
    }

    setIsPreparingImage(true);
    setLensError(null);
    try {
      const prepared = await prepareLensImageFromFile(file);
      setLensImage(prepared);
    } catch (err) {
      setLensError(
        err instanceof Error ? err.message : 'Gagal memproses foto soal.'
      );
    } finally {
      setIsPreparingImage(false);
    }
  };

  const handleLensFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    void processLensFile(file);
    e.target.value = '';
  };

  const handleLensDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingImage(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void processLensFile(file);
    }
  };

  const handleLensPaste = (e: ClipboardEvent<HTMLElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          void processLensFile(file);
          break;
        }
      }
    }
  };

  const handleSubmitMateri = (e: FormEvent) => {
    e.preventDefault();
    if (isLoading || isParsingFile || isFetchingYoutube) return;

    const cleanTopic = topic.trim();
    const cleanYtInput = youtubeInput.trim();
    let validatedYtUrl = youtubeInfo?.url;

    if (!validatedYtUrl && cleanYtInput) {
      const check = parseYouTubeUrlStrict(cleanYtInput);
      if (!check.ok) {
        setFormError(check.error);
        return;
      }
      validatedYtUrl = check.canonicalUrl;
    }

    const combinedText = [notesText.trim(), attachment?.textContent?.trim()]
      .filter(Boolean)
      .join('\n\n');

    if (
      !cleanTopic &&
      !combinedText &&
      !attachment?.base64Data &&
      !validatedYtUrl
    ) {
      setFormError(
        'Ketik judul buku/topik, tempel link YouTube, atau unggah materi dulu ya.'
      );
      topicInputRef.current?.focus();
      return;
    }

    setFormError(null);
    onGenerate({
      topic: cleanTopic,
      focus: focus.trim() || undefined,
      notesText: combinedText || undefined,
      youtubeUrl: validatedYtUrl,
      youtubeTitle: youtubeInfo?.title,
      youtubeTranscript: youtubeInfo?.transcriptExcerpt,
      attachment: attachment?.base64Data ? attachment : null,
    });
  };

  const handleSubmitLens = (e: FormEvent) => {
    e.preventDefault();
    if (isLoading || isPreparingImage) return;

    if (!lensImage) {
      setLensError(
        'Ambil atau unggah foto soal dulu ya supaya aku bisa membacanya dan menjelaskan logikanya.'
      );
      return;
    }

    setLensError(null);
    onSolveLens({
      image: lensImage,
      extraQuestion: lensExtraQuestion.trim() || undefined,
    });
  };

  const bookmarkTabs: Array<{
    id: InputWorkspaceMode;
    label: string;
    icon: typeof BookOpen;
  }> = [
    { id: 'materi', label: 'Rangkum Materi', icon: BookOpen },
    { id: 'lensa', label: 'Lensa Soal', icon: ScanLine },
    { id: 'chat', label: 'Chat AI', icon: MessageCircle },
  ];

  return (
    <section
      aria-labelledby="study-input-heading"
      data-testid="kinfolk-journal-sheet"
      className="min-w-0"
    >
      {/* Top Bookmark-Style Tabs + Quick Sample Action */}
      <div className="flex flex-wrap items-end justify-between gap-2 pl-1 sm:pl-3">
        <div
          role="group"
          aria-label="Pilih cara belajar"
          className="flex items-end gap-1.5"
        >
          {bookmarkTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  onModeChange(tab.id);
                  setFormError(null);
                  setLensError(null);
                }}
                aria-pressed={isActive}
                disabled={isLoading}
                className={`inline-flex items-center gap-1.5 px-3 sm:px-4 rounded-t-lg border border-b-0 text-xs sm:text-sm font-medium transition-colors duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-[#FFFDFB] border-[#E5D6D3] border-t-2 border-t-[#B36274] text-[#2D2627] pt-2.5 pb-2.5 relative z-10 -mb-px'
                    : 'bg-[#F7EFEF] border-[#E5D6D3] text-[#756769] hover:text-[#2D2627] hover:bg-[#FAF5F4] py-2 mb-0'
                }`}
              >
                <Icon
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isActive ? 'text-[#B36274]' : 'text-[#756769]'
                  }`}
                  aria-hidden="true"
                />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {mode === 'materi' && !hasActiveLesson && (
          <button
            type="button"
            onClick={() => {
              setFormError(null);
              onLoadSamplePreview();
            }}
            disabled={isLoading}
            className="pb-2 text-xs font-medium text-[#B36274] hover:text-[#9E5162] underline underline-offset-4 decoration-[#B36274]/45 transition-colors duration-250 cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            Lihat contoh rangkuman
          </button>
        )}

        {mode === 'lensa' && !hasActiveLens && (
          <button
            type="button"
            onClick={() => {
              setLensError(null);
              onLoadSampleLens();
            }}
            disabled={isLoading}
            className="pb-2 text-xs font-medium text-[#B36274] hover:text-[#9E5162] underline underline-offset-4 decoration-[#B36274]/45 transition-colors duration-250 cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            Lihat contoh hasil Lensa Soal
          </button>
        )}
      </div>

      {/* Kinfolk Ruled Open Journal Page */}
      <div className="journal-ruled-paper border border-[#E5D6D3] rounded-b-xl rounded-tr-xl rounded-tl-sm p-5 sm:p-6 space-y-4">
        <AnimatePresence mode="wait" initial={false}>
          {mode === 'materi' && (
            <motion.div
              key="journal-mode-materi"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.32, ease: EASE_CALM }}
              className="space-y-4"
            >
              <div className="pb-2 border-b border-[#F0E6E4]">
                <h2
                  id="study-input-heading"
                  className="font-serif text-2xl sm:text-[27px] font-medium text-[#2D2627] leading-snug"
                >
                  Mau Belajar Apa Hari Ini?
                </h2>
                <p className="mt-1 text-sm text-[#756769]">
                  Tulis topik ujian, tempel link YouTube, atau unggah PPTX, Word,
                  Excel, maupun catatan kuliahmu.
                </p>
              </div>

              <form onSubmit={handleSubmitMateri} noValidate className="space-y-3.5">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                  {/* Primary Book or Topic Input */}
                  <div className="md:col-span-7">
                    <label
                      htmlFor="topic-input"
                      className="block text-xs font-medium text-[#756769] mb-1.5"
                    >
                      Judul buku, bab, atau topik ujian
                    </label>
                    <div className="relative">
                      <Search
                        className="w-4 h-4 text-[#756769] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        ref={topicInputRef}
                        id="topic-input"
                        type="text"
                        value={topic}
                        aria-invalid={Boolean(formError)}
                        aria-describedby={formError ? 'study-topic-error' : undefined}
                        onChange={(e) => {
                          setTopic(e.target.value);
                          if (formError) setFormError(null);
                        }}
                        disabled={isLoading}
                        placeholder="Ketik judul buku, bab materi, atau topik ujian..."
                        className={`w-full bg-[#FFFDFB] border rounded-lg pl-10 pr-4 py-2.5 text-[15px] text-[#2D2627] placeholder:text-[#756769]/65 focus:border-[#B36274] transition-colors duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] disabled:opacity-60 ${
                          formError ? 'border-[#C97A7E]' : 'border-[#E5D6D3]'
                        }`}
                      />
                    </div>
                  </div>

                  {/* Optional Focus Filter */}
                  <div className="md:col-span-5">
                    <label
                      htmlFor="focus-input"
                      className="block text-xs font-medium text-[#756769] mb-1.5"
                    >
                      Fokus Pembahasan (opsional)
                    </label>
                    <input
                      id="focus-input"
                      type="text"
                      value={focus}
                      onChange={(e) => setFocus(e.target.value)}
                      disabled={isLoading}
                      placeholder="Misal: rumus & konsep inti"
                      className="w-full bg-[#FFFDFB] border border-[#E5D6D3] rounded-lg px-4 py-2.5 text-[15px] text-[#2D2627] placeholder:text-[#756769]/65 focus:border-[#B36274] transition-colors duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] disabled:opacity-60"
                    />
                  </div>
                </div>

                {/* Clickable Tilted Pastel Sticker Pills */}
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#756769]">
                  <span className="inline-flex items-center gap-1.5 text-[#756769] mr-0.5">
                    <BookOpen className="w-3.5 h-3.5 text-[#B36274]" aria-hidden="true" />
                    <span>Contoh topik:</span>
                  </span>
                  {SUGGESTED_TOPICS.map((item) => {
                    const isSelected = topic.trim() === item.label;
                    return (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => {
                          setTopic(item.label);
                          if (formError) setFormError(null);
                        }}
                        disabled={isLoading}
                        data-testid="topic-sticker-pill"
                        className={`sticker-pill inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium cursor-pointer text-left ${
                          item.chipClass
                        } ${isSelected ? 'ring-1 ring-[#B36274]/60 border-[#B36274]' : ''}`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>

                {/* Collapsible Multi-Source Upload & YouTube Dropzone */}
                <div className="pt-1 border-t border-[#F0E6E4]">
                  <button
                    type="button"
                    onClick={() => setShowNotesPanel((prev) => !prev)}
                    aria-expanded={showNotesPanel}
                    data-testid="upload-accordion-toggle"
                    className="inline-flex items-center gap-2 text-left text-xs sm:text-sm font-medium text-[#756769] hover:text-[#2D2627] py-1 transition-colors duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer"
                  >
                    <span>
                      Punya file PPTX, Word, Excel, PDF, catatan, atau link YouTube? Tambah di sini
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        showNotesPanel ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  <AnimatePresence initial={false}>
                    {showNotesPanel && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.32, ease: EASE_CALM }}
                        className="overflow-hidden"
                      >
                        <div className="pt-3 space-y-3.5 bg-[#FAF5F4]/80 border border-[#E5D6D3] rounded-lg p-4 mt-1">
                          {/* YouTube Link Loader */}
                          <div className="space-y-2">
                            <label
                              htmlFor="youtube-link-input"
                              className="block text-xs font-medium text-[#756769]"
                            >
                              Link Video YouTube Pembelajaran (opsional)
                            </label>
                            <div className="flex flex-col sm:flex-row gap-2">
                              <div className="relative flex-1">
                                <Link2
                                  className="w-4 h-4 text-[#756769] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                                  aria-hidden="true"
                                />
                                <input
                                  id="youtube-link-input"
                                  type="url"
                                  value={youtubeInput}
                                  onChange={(e) => {
                                    setYoutubeInput(e.target.value);
                                    if (youtubeInfo) setYoutubeInfo(null);
                                    if (formError) setFormError(null);
                                  }}
                                  disabled={isLoading || isFetchingYoutube}
                                  placeholder="https://www.youtube.com/watch?v=... atau https://youtu.be/..."
                                  className="w-full bg-[#FFFDFB] border border-[#E5D6D3] rounded-lg pl-10 pr-4 py-2 text-sm text-[#2D2627] placeholder:text-[#756769]/65 focus:border-[#B36274] transition-colors duration-250"
                                />
                              </div>
                              <button
                                type="button"
                                onClick={() => void handleFetchYouTube()}
                                disabled={isLoading || isFetchingYoutube || !youtubeInput.trim()}
                                className="btn-editorial inline-flex items-center justify-center bg-[#FFFDFB] hover:bg-[#F7EFEF] border border-[#E5D6D3] text-xs font-medium text-[#2D2627] min-h-[40px] px-4 py-2 rounded-lg cursor-pointer disabled:opacity-55 whitespace-nowrap"
                              >
                                {isFetchingYoutube ? 'Membaca Video...' : 'Ambil Info Video'}
                              </button>
                            </div>

                            {youtubeInfo && (
                              <div className="flex items-center justify-between gap-3 bg-[#FFFDFB] border border-[#5C7A6B]/45 rounded-lg px-3.5 py-2 text-xs">
                                <div className="min-w-0">
                                  <p className="font-medium text-[#2D2627] truncate">
                                    Video siap dirangkum: {youtubeInfo.title}
                                  </p>
                                  <p className="text-[#756769]">
                                    {youtubeInfo.authorName ? `${youtubeInfo.authorName} · ` : ''}
                                    {youtubeInfo.hasTranscript
                                      ? 'Transkrip video terbaca otomatis'
                                      : 'Menggunakan judul & konteks topik video'}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={handleClearYoutube}
                                  aria-label="Hapus sumber YouTube"
                                  className="inline-flex items-center justify-center min-w-[34px] min-h-[34px] text-[#756769] hover:text-[#9E5162] cursor-pointer"
                                >
                                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                              </div>
                            )}
                          </div>

                          {/* Personal Notes Textarea */}
                          <div>
                            <label
                              htmlFor="personal-notes-textarea"
                              className="block text-xs font-medium text-[#756769] mb-1.5"
                            >
                              Tempel catatan kuliah atau ringkasanmu
                            </label>
                            <textarea
                              id="personal-notes-textarea"
                              rows={3}
                              value={notesText}
                              onChange={(e) => {
                                setNotesText(e.target.value);
                                if (formError) setFormError(null);
                              }}
                              disabled={isLoading}
                              placeholder="Tempel poin-poin catatan dosen atau bagian yang masih bikin bingung di sini..."
                              className="w-full bg-[#FFFDFB] border border-[#E5D6D3] rounded-lg px-3.5 py-2.5 text-sm text-[#2D2627] placeholder:text-[#756769]/65 focus:border-[#B36274] transition-colors duration-250"
                            />
                          </div>

                          {/* Multi-Format Upload Button */}
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex flex-wrap items-center gap-3">
                              <input
                                ref={fileInputRef}
                                id="notes-file-upload"
                                type="file"
                                accept=".pdf,.pptx,.docx,.xlsx,.csv,.txt,application/pdf,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv,text/plain"
                                onChange={(e) => void handleFileChange(e)}
                                className="sr-only"
                              />
                              <label
                                htmlFor="notes-file-upload"
                                className="btn-editorial inline-flex items-center justify-center gap-2 bg-[#FFFDFB] hover:bg-[#F7EFEF] border border-[#E5D6D3] text-xs font-medium text-[#2D2627] min-h-[42px] px-4 py-2 rounded-lg cursor-pointer whitespace-nowrap"
                              >
                                <Upload className="w-3.5 h-3.5 text-[#B36274]" aria-hidden="true" />
                                <span>
                                  {isParsingFile
                                    ? 'Membaca isi file...'
                                    : 'Unggah PPTX, Word, Excel, PDF, atau TXT'}
                                </span>
                              </label>

                              {attachment && (
                                <div className="inline-flex items-center gap-2 bg-[#FFFDFB] border border-[#B36274]/40 text-xs text-[#2D2627] min-h-[42px] pl-3 pr-1.5 rounded-lg">
                                  <FileText
                                    className="w-3.5 h-3.5 text-[#B36274] shrink-0"
                                    aria-hidden="true"
                                  />
                                  <div className="min-w-0">
                                    <p className="max-w-[180px] truncate font-medium">
                                      {attachment.fileName}
                                    </p>
                                    {attachment.summaryLabel && (
                                      <p className="text-[11px] text-[#756769]">
                                        {attachment.summaryLabel}
                                      </p>
                                    )}
                                  </div>
                                  <button
                                    type="button"
                                    onClick={handleClearAttachment}
                                    aria-label={`Hapus file ${attachment.fileName}`}
                                    className="inline-flex items-center justify-center min-w-[34px] min-h-[34px] text-[#756769] hover:text-[#9E5162] rounded-md transition-colors cursor-pointer"
                                  >
                                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                                  </button>
                                </div>
                              )}
                            </div>
                            <span className="text-[11px] text-[#756769]">
                              Maks. 12 MB · PPTX, DOCX, XLSX, CSV, PDF, TXT
                            </span>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {formError && (
                  <p
                    id="study-topic-error"
                    role="alert"
                    className="text-sm text-[#9E5162] bg-[#F7EFEF] border border-[#C97A7E]/50 rounded-lg px-4 py-2.5"
                  >
                    {formError}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <button
                    type="submit"
                    disabled={isLoading || isParsingFile || isFetchingYoutube}
                    className="btn-editorial w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#B36274] hover:bg-[#9E5162] disabled:opacity-60 text-[#FFFDFB] text-sm font-medium min-h-[44px] px-6 py-2.5 rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    <span>
                      {isLoading ? 'Lagi Menyiapkan Materi...' : 'Mulai Rangkum Materi'}
                    </span>
                  </button>
                </div>
              </form>
            </motion.div>
          )}

          {mode === 'lensa' && (
            <motion.div
              key="journal-mode-lensa"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.32, ease: EASE_CALM }}
              className="space-y-4"
            >
              <div className="pb-2 border-b border-[#F0E6E4]">
                <h2
                  id="study-input-heading"
                  className="font-serif text-2xl sm:text-[27px] font-medium text-[#2D2627] leading-snug"
                >
                  Foto Soal &amp; Pahami Logikanya
                </h2>
                <p className="mt-1 text-sm text-[#756769]">
                  Foto soal Matematika, Fisika, Kimia, atau materi kuliah apa saja—aku
                  jawab sekaligus jelaskan alur pikirnya supaya langsung nyambung.
                </p>
              </div>

              <form
                onSubmit={handleSubmitLens}
                noValidate
                onPaste={handleLensPaste}
                className="space-y-4"
              >
                <input
                  ref={lensFileInputRef}
                  id="lens-file-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleLensFileChange}
                  className="sr-only"
                />

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingImage(true);
                  }}
                  onDragLeave={() => setIsDraggingImage(false)}
                  onDrop={handleLensDrop}
                  className={`rounded-xl border transition-colors duration-250 p-5 ${
                    isDraggingImage
                      ? 'border-[#B36274] bg-[#F7EFEF]'
                      : lensError && !lensImage
                      ? 'border-[#C97A7E] bg-[#FFFDFB]'
                      : 'border-dashed border-[#E5D6D3] bg-[#FAF5F4]/70'
                  }`}
                >
                  {lensImage ? (
                    <div className="flex flex-col sm:flex-row items-center gap-5">
                      <div className="w-full sm:w-44 h-32 bg-[#FFFDFB] border border-[#E5D6D3] rounded-lg p-1.5 flex items-center justify-center shrink-0">
                        <img
                          src={lensImage.previewDataUrl}
                          alt={`Pratinjau ${lensImage.fileName}`}
                          className="max-w-full max-h-full object-contain rounded"
                        />
                      </div>
                      <div className="flex-1 w-full space-y-3 text-center sm:text-left">
                        <div>
                          <p className="text-xs font-medium text-[#B36274]">
                            Foto soal siap dibaca
                          </p>
                          <p className="text-sm text-[#2D2627] font-medium truncate max-w-xs mx-auto sm:mx-0">
                            {lensImage.fileName}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                          <button
                            type="button"
                            onClick={() => setIsCameraOpen(true)}
                            disabled={isLoading || isPreparingImage}
                            className="btn-editorial inline-flex items-center gap-1.5 bg-[#F7EFEF] hover:bg-[#F4E6E8] border border-[#E5D6D3] text-xs font-medium text-[#2D2627] min-h-[38px] px-3.5 py-1.5 rounded-lg cursor-pointer"
                          >
                            <Camera className="w-3.5 h-3.5 text-[#B36274]" aria-hidden="true" />
                            <span>Foto Ulang</span>
                          </button>
                          <label
                            htmlFor="lens-file-upload"
                            className="btn-editorial inline-flex items-center gap-1.5 bg-[#FFFDFB] hover:bg-[#F7EFEF] border border-[#E5D6D3] text-xs font-medium text-[#2D2627] min-h-[38px] px-3.5 py-1.5 rounded-lg cursor-pointer"
                          >
                            <Upload className="w-3.5 h-3.5 text-[#B36274]" aria-hidden="true" />
                            <span>Ganti File</span>
                          </label>
                          <button
                            type="button"
                            onClick={() => setLensImage(null)}
                            disabled={isLoading}
                            className="btn-editorial inline-flex items-center gap-1 text-xs font-medium text-[#9E5162] hover:bg-[#F7EFEF] min-h-[38px] px-3 py-1.5 rounded-lg cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Hapus</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center space-y-3 py-1">
                      <div className="mx-auto w-10 h-10 rounded-full bg-[#F7EFEF] border border-[#E5D6D3] flex items-center justify-center text-[#B36274]">
                        <ImageIcon className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <div className="space-y-1">
                        <p className="text-sm font-medium text-[#2D2627]">
                          {isPreparingImage
                            ? 'Menyiapkan foto soal...'
                            : 'Ambil foto soal atau pilih tangkapan layar'}
                        </p>
                        <p className="text-xs text-[#756769]">
                          Bisa foto tulisan tangan, buku cetak, atau tekan{' '}
                          <span className="font-medium text-[#2D2627]">Ctrl+V</span>{' '}
                          untuk tempel screenshot di sini.
                        </p>
                      </div>

                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => setIsCameraOpen(true)}
                          disabled={isLoading || isPreparingImage}
                          className="btn-editorial w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#F7EFEF] hover:bg-[#F4E6E8] border border-[#E5D6D3] text-xs sm:text-sm font-medium text-[#2D2627] min-h-[42px] px-4 py-2 rounded-lg cursor-pointer sm:whitespace-nowrap"
                        >
                          <Camera className="w-4 h-4 text-[#B36274] shrink-0" aria-hidden="true" />
                          <span>Buka Kamera</span>
                        </button>

                        <label
                          htmlFor="lens-file-upload"
                          className="btn-editorial w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#FFFDFB] hover:bg-[#F7EFEF] border border-[#E5D6D3] text-xs sm:text-sm font-medium text-[#2D2627] min-h-[42px] px-4 py-2 rounded-lg cursor-pointer sm:whitespace-nowrap"
                        >
                          <Upload className="w-4 h-4 text-[#B36274] shrink-0" aria-hidden="true" />
                          <span>Pilih Foto dari Galeri</span>
                        </label>
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="lens-extra-input"
                    className="block text-xs font-medium text-[#756769] mb-1.5"
                  >
                    Bagian mana yang bikin bingung? (opsional)
                  </label>
                  <input
                    id="lens-extra-input"
                    type="text"
                    value={lensExtraQuestion}
                    onChange={(e) => setLensExtraQuestion(e.target.value)}
                    disabled={isLoading}
                    placeholder="Misal: kenapa angkanya dipindah ruas, atau fokus kerjakan nomor 2..."
                    className="w-full bg-[#FFFDFB] border border-[#E5D6D3] rounded-lg px-4 py-2.5 text-sm text-[#2D2627] placeholder:text-[#756769]/65 focus:border-[#B36274] transition-colors duration-250 disabled:opacity-60"
                  />
                </div>

                {lensError && (
                  <p
                    role="alert"
                    className="text-sm text-[#9E5162] bg-[#F7EFEF] border border-[#C97A7E]/50 rounded-lg px-4 py-2.5"
                  >
                    {lensError}
                  </p>
                )}

                <div className="pt-0.5">
                  <button
                    type="submit"
                    disabled={isLoading || isPreparingImage}
                    className="btn-editorial w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#B36274] hover:bg-[#9E5162] disabled:opacity-60 text-[#FFFDFB] text-sm font-medium min-h-[44px] px-6 py-2.5 rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    <ScanLine className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {isLoading ? 'Lagi Membaca Foto...' : 'Baca & Jelaskan Soal Ini'}
                    </span>
                  </button>
                </div>
              </form>
            </motion.div>
          )}

          {mode === 'chat' && (
            <motion.div
              key="journal-mode-chat"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.32, ease: EASE_CALM }}
            >
              <h2 id="study-input-heading" className="sr-only">
                Ngobrol dan Pecahkan Soal Bareng AI
              </h2>
              {chatSlot}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Compact Row of Recent Topics Styled as Mini Pastel Sticky Notes */}
        {mode !== 'chat' &&
          !hasActiveLesson &&
          !hasActiveLens &&
          recentTopics.length > 0 &&
          onSelectRecentTopic && (
            <div
              data-testid="recent-sticky-notes"
              className="pt-3.5 border-t border-[#F0E6E4] space-y-2"
            >
              <p className="text-[11px] font-medium tracking-wide text-[#756769]">
                Catatan tempel topik terakhir:
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {recentTopics.slice(0, 4).map((entry, idx) => {
                  const tint = STICKY_NOTE_TINTS[idx % STICKY_NOTE_TINTS.length];
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => onSelectRecentTopic(entry)}
                      data-testid="recent-sticky-note-card"
                      className={`sticky-note-card relative text-left rounded-lg border px-2.5 py-2 cursor-pointer transition-colors ${tint.card}`}
                    >
                      <span
                        aria-hidden="true"
                        className={`block w-6 h-1.5 rounded-full border mb-1 ${tint.tape}`}
                      />
                      <p className="text-xs font-semibold text-[#2D2627] line-clamp-1">
                        {entry.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#756769] truncate">
                        {entry.subjectContext
                          ? entry.subjectContext
                          : entry.isSample
                          ? 'Contoh siap buka'
                          : 'Klik untuk buka lagi'}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
      </div>

      <CameraCaptureModal
        isOpen={isCameraOpen}
        onCapture={(captured) => {
          setLensImage(captured);
          setLensError(null);
        }}
        onPickFromFile={() => lensFileInputRef.current?.click()}
        onClose={() => setIsCameraOpen(false)}
      />
    </section>
  );
}
