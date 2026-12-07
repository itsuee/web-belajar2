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
  ArrowRight,
  ArrowUpRight,
  Atom,
  BookOpen,
  Calculator,
  Camera,
  ChevronRight,
  Dna,
  FileText,
  Image as ImageIcon,
  Link2,
  Paperclip,
  Scale,
  ScanLine,
  Search,
  Upload,
  X,
} from 'lucide-react';
import type {
  InputWorkspaceMode,
  LensImageAttachment,
  NoteAttachment,
  StudyCheckpointItem,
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
  studyCheckpoints?: StudyCheckpointItem[];
  onSelectCheckpoint?: (checkpoint: StudyCheckpointItem) => void;
  chatSlot?: ReactNode;
}

const SUBJECT_CARDS: ReadonlyArray<{
  id: string;
  subject: string;
  topic: string;
  subtitle: string;
  bgClass: string;
  iconBgClass: string;
  icon: typeof Dna;
  sampleKey?: 'sel' | 'newton';
}> = [
  {
    id: 'subj-bio',
    subject: 'Biologi Campbell',
    topic: 'Biologi Campbell Bab Sel: Struktur, Organel, & Komunikasi Sel',
    subtitle: 'Organel, energi ATP, & membran sel',
    bgClass: 'bg-[#E8F0EA] border-[#4A7C59]/18 hover:border-[#4A7C59]/45',
    iconBgClass: 'bg-white/85 text-[#4A7C59]',
    icon: Dna,
    sampleKey: 'sel',
  },
  {
    id: 'subj-fisika',
    subject: 'Fisika Dasar',
    topic: 'Fisika Dasar: Hukum Newton & Gaya Gesek',
    subtitle: 'Diagram gaya bebas & langkah hitung',
    bgClass: 'bg-[#E6EFF5] border-[#3F6885]/18 hover:border-[#3F6885]/45',
    iconBgClass: 'bg-white/85 text-[#3B6984]',
    icon: Atom,
    sampleKey: 'newton',
  },
  {
    id: 'subj-akuntansi',
    subject: 'Pengantar Akuntansi',
    topic: 'Pengantar Akuntansi: Persamaan Dasar',
    subtitle: 'Aset, liabilitas, ekuitas, & jurnal',
    bgClass: 'bg-[#F7F1DF] border-[#967E36]/20 hover:border-[#967E36]/45',
    iconBgClass: 'bg-white/85 text-[#8A6D22]',
    icon: Calculator,
  },
  {
    id: 'subj-hukum',
    subject: 'Hukum Perdata',
    topic: 'Hukum Perdata: Perikatan & Kontrak',
    subtitle: 'Syarat sah perjanjian & wanprestasi',
    bgClass: 'bg-[#F5EAE6] border-[#D47259]/22 hover:border-[#D47259]/50',
    iconBgClass: 'bg-white/85 text-[#B4533B]',
    icon: Scale,
  },
];

const EASE_FLUID = [0.16, 1, 0.3, 1] as const;

export function StudyInputPanel({
  mode,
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
  studyCheckpoints = [],
  onSelectCheckpoint,
  chatSlot,
}: StudyInputPanelProps) {
  const [topic, setTopic] = useState(initialTopic);
  const [focus, setFocus] = useState(initialFocus);
  const [showAttachmentDrawer, setShowAttachmentDrawer] = useState(false);
  const [notesText, setNotesText] = useState('');
  const [attachment, setAttachment] = useState<NoteAttachment | null>(null);
  const [isParsingFile, setIsParsingFile] = useState(false);

  const [youtubeInput, setYoutubeInput] = useState('');
  const [youtubeInfo, setYoutubeInfo] = useState<YouTubeSourceInfo | null>(null);
  const [isFetchingYoutube, setIsFetchingYoutube] = useState(false);

  const [formError, setFormError] = useState<string | null>(null);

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

  const hasExtraAttachments = Boolean(
    attachment || youtubeInfo || notesText.trim() || focus.trim()
  );

  if (mode === 'lensa') {
    return (
      <section
        aria-labelledby="study-input-heading"
        data-testid="lens-input-card"
        className="max-w-3xl mx-auto spatial-card rounded-3xl p-6 sm:p-8 space-y-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[var(--border-hairline)]">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--accent-matcha)]">
              Lensa Soal
            </p>
            <h2
              id="study-input-heading"
              className="font-serif text-2xl sm:text-[30px] font-medium text-[var(--text-primary)] leading-tight"
            >
              Foto Soal &amp; Pahami Logikanya
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">
              Foto soal hitungan atau esai—aku berikan jawaban akhir beserta logika langkah demi langkahnya.
            </p>
          </div>

          {!hasActiveLens && (
            <button
              type="button"
              onClick={() => {
                setLensError(null);
                onLoadSampleLens();
              }}
              disabled={isLoading}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-matcha)] hover:text-[var(--accent-matcha-hover)] underline underline-offset-4 cursor-pointer min-h-[36px]"
            >
              <span>Lihat contoh hasil Lensa</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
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
            className={`rounded-2xl border transition-colors duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] p-5 ${
              isDraggingImage
                ? 'border-[var(--accent-matcha)] bg-[#E8F0EA]'
                : lensError && !lensImage
                ? 'border-[#D47259] bg-[#F5EAE6]/60'
                : 'border-dashed border-[var(--accent-matcha)]/35 bg-[#FAF9F5]'
            }`}
          >
            {lensImage ? (
              <div className="flex flex-col sm:flex-row items-center gap-5">
                <div className="w-full sm:w-44 h-32 bg-white border border-[var(--border-hairline)] rounded-2xl p-1.5 flex items-center justify-center shrink-0">
                  <img
                    src={lensImage.previewDataUrl}
                    alt={`Pratinjau ${lensImage.fileName}`}
                    className="max-w-full max-h-full object-contain rounded-xl"
                  />
                </div>
                <div className="flex-1 w-full space-y-3 text-center sm:text-left">
                  <div>
                    <p className="text-xs font-semibold text-[var(--accent-matcha)]">
                      Foto soal siap dibaca
                    </p>
                    <p className="text-sm text-[var(--text-primary)] font-medium truncate max-w-xs mx-auto sm:mx-0">
                      {lensImage.fileName}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                    <button
                      type="button"
                      onClick={() => setIsCameraOpen(true)}
                      disabled={isLoading || isPreparingImage}
                      className="btn-spatial inline-flex items-center gap-1.5 bg-white border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-primary)] min-h-[38px] px-3.5 rounded-full cursor-pointer"
                    >
                      <Camera
                        className="w-3.5 h-3.5 text-[var(--accent-matcha)]"
                        aria-hidden="true"
                      />
                      <span>Foto Ulang</span>
                    </button>
                    <label
                      htmlFor="lens-file-upload"
                      className="btn-spatial inline-flex items-center gap-1.5 bg-white border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-primary)] min-h-[38px] px-3.5 rounded-full cursor-pointer"
                    >
                      <Upload
                        className="w-3.5 h-3.5 text-[var(--accent-matcha)]"
                        aria-hidden="true"
                      />
                      <span>Ganti File</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setLensImage(null)}
                      disabled={isLoading}
                      className="btn-spatial inline-flex items-center gap-1 text-xs font-medium text-[#9F4E34] hover:bg-[#F5EAE6] min-h-[38px] px-3 rounded-full cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Hapus</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center space-y-3 py-2">
                <div className="mx-auto w-11 h-11 rounded-2xl bg-[#E8F0EA] border border-[#4A7C59]/20 flex items-center justify-center text-[var(--accent-matcha)]">
                  <ImageIcon className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-[var(--text-primary)]">
                    {isPreparingImage
                      ? 'Menyiapkan foto soal...'
                      : 'Ambil foto soal atau pilih tangkapan layar'}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Bisa foto tulisan tangan, buku cetak, atau tekan{' '}
                    <span className="font-semibold text-[var(--text-primary)]">Ctrl+V</span>{' '}
                    untuk menempel gambar.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIsCameraOpen(true)}
                    disabled={isLoading || isPreparingImage}
                    className="btn-spatial inline-flex items-center justify-center gap-2 bg-white border border-[var(--border-hairline)] text-xs sm:text-sm font-medium text-[var(--text-primary)] min-h-[42px] px-4 rounded-full cursor-pointer"
                  >
                    <Camera
                      className="w-4 h-4 text-[var(--accent-matcha)] shrink-0"
                      aria-hidden="true"
                    />
                    <span>Buka Kamera</span>
                  </button>

                  <label
                    htmlFor="lens-file-upload"
                    className="btn-spatial inline-flex items-center justify-center gap-2 bg-white border border-[var(--border-hairline)] text-xs sm:text-sm font-medium text-[var(--text-primary)] min-h-[42px] px-4 rounded-full cursor-pointer"
                  >
                    <Upload
                      className="w-4 h-4 text-[var(--accent-matcha)] shrink-0"
                      aria-hidden="true"
                    />
                    <span>Pilih Foto dari Galeri</span>
                  </label>
                </div>
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="lens-extra-input"
              className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5"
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
              className="w-full bg-[#FAF9F5] border border-[var(--border-hairline)] rounded-2xl px-4 min-h-[44px] py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/65 focus:border-[var(--border-focus)] transition-colors duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)]"
            />
          </div>

          {lensError && (
            <p
              role="alert"
              className="text-sm text-[#9F4E34] bg-[#F5EAE6] border border-[#D47259]/40 rounded-2xl px-4 py-2.5"
            >
              {lensError}
            </p>
          )}

          <button
            type="submit"
            disabled={isLoading || isPreparingImage}
            className="btn-spatial w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[var(--accent-matcha)] hover:bg-[var(--accent-matcha-hover)] text-white disabled:opacity-60 text-sm font-semibold min-h-[46px] px-6 py-2.5 rounded-full cursor-pointer whitespace-nowrap"
          >
            <ScanLine className="w-4 h-4" aria-hidden="true" />
            <span>
              {isLoading ? 'Lagi Membaca Foto...' : 'Baca & Jelaskan Soal Ini'}
            </span>
          </button>
        </form>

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

  if (mode === 'chat') {
    return (
      <section
        aria-labelledby="study-input-heading"
        className="max-w-4xl mx-auto"
      >
        <h2 id="study-input-heading" className="sr-only">
          Chat AI Pemecah Masalah
        </h2>
        {chatSlot}
      </section>
    );
  }

  // Open Airy Center Hero ("Mau belajar apa hari ini?")
  return (
    <div data-testid="spatial-home-hero" className="space-y-8 sm:space-y-10 pt-4 sm:pt-8">
      {/* Centered Hero Title + Wide Pill Search Bar */}
      <section
        aria-labelledby="study-input-heading"
        className="max-w-[740px] mx-auto text-center space-y-5"
      >
        <div className="space-y-2.5">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F0EA] border border-[#4A7C59]/20 px-3.5 py-1 text-xs font-semibold text-[#3D684A]">
            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Meja Belajar Tenang · Lintas Buku, Jurnal &amp; Hitungan</span>
          </p>
          <h2
            id="study-input-heading"
            className="font-serif text-3xl sm:text-[42px] font-medium text-[var(--text-primary)] leading-[1.15] tracking-[-0.02em] text-balance"
          >
            Mau belajar apa hari ini?
          </h2>
          <p className="text-sm sm:text-base text-[var(--text-secondary)] max-w-xl mx-auto leading-relaxed">
            Tulis topik ujian, unggah PPTX, Word, Excel, PDF, catatanmu, atau tempel link YouTube—biar kita pelajari pelan-pelan sampai benar-benar paham.
          </p>
        </div>

        {/* Wide Pill Search Bar + Attachment Trigger + Matcha Mulai Pill */}
        <form onSubmit={handleSubmitMateri} noValidate className="space-y-3 text-left">
          <div
            className={`max-w-[680px] mx-auto flex items-center gap-2 bg-white border rounded-full p-1.5 pl-4 shadow-[0_8px_28px_-6px_rgba(31,36,33,0.06)] transition-colors duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] focus-within:border-[var(--accent-matcha)] ${
              formError ? 'border-[#D47259]' : 'border-[var(--border-hairline)]'
            }`}
          >
            <Search
              className="w-4 h-4 text-[var(--accent-matcha)] shrink-0"
              aria-hidden="true"
            />

            <input
              ref={topicInputRef}
              id="topic-input"
              type="text"
              value={topic}
              aria-label="Judul buku, bab, atau topik ujian"
              aria-invalid={Boolean(formError)}
              aria-describedby={formError ? 'study-topic-error' : undefined}
              onChange={(e) => {
                setTopic(e.target.value);
                if (formError) setFormError(null);
              }}
              disabled={isLoading}
              placeholder="Ketik topik, misal: Hukum Newton, Bab Sel, atau Akuntansi..."
              className="flex-1 min-w-0 bg-transparent text-sm sm:text-[15px] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/65 focus:outline-none min-h-[42px]"
            />

            {/* Optional Multi-Source Attachment Trigger */}
            <button
              type="button"
              onClick={() => setShowAttachmentDrawer((prev) => !prev)}
              aria-expanded={showAttachmentDrawer}
              aria-label="Lampirkan PPTX, Word, Excel, PDF, catatan, atau link YouTube"
              data-testid="upload-accordion-toggle"
              title="Unggah PPTX, Word, Excel, PDF, catatan, atau YouTube"
              className={`relative inline-flex items-center justify-center gap-1 rounded-full px-3 min-h-[38px] text-xs font-medium cursor-pointer transition-colors duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] shrink-0 ${
                showAttachmentDrawer || hasExtraAttachments
                  ? 'bg-[#E8F0EA] text-[#3D684A] border border-[#4A7C59]/25'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[#FAF9F5]'
              }`}
            >
              <Paperclip className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Lampiran</span>
              {hasExtraAttachments && (
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-matcha)]" />
              )}
            </button>

            <button
              type="submit"
              disabled={isLoading || isParsingFile || isFetchingYoutube}
              data-testid="hero-submit-btn"
              className="btn-spatial inline-flex items-center justify-center gap-1.5 bg-[var(--accent-matcha)] hover:bg-[var(--accent-matcha-hover)] text-white disabled:opacity-60 text-xs sm:text-sm font-semibold min-h-[42px] px-5 sm:px-6 rounded-full cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>{isLoading ? 'Menyiapkan...' : 'Mulai'}</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          {/* Active Attachment Quick Badges + Sample Trigger */}
          <div className="max-w-[680px] mx-auto flex flex-wrap items-center justify-between gap-2 px-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
              {attachment && (
                <span className="inline-flex items-center gap-1.5 bg-[#E8F0EA] border border-[#4A7C59]/25 rounded-full pl-3 pr-1.5 py-1 text-xs font-medium text-[var(--text-primary)]">
                  <FileText className="w-3 h-3 text-[var(--accent-matcha)]" aria-hidden="true" />
                  <span className="max-w-[160px] truncate">{attachment.fileName}</span>
                  <button
                    type="button"
                    onClick={handleClearAttachment}
                    aria-label="Hapus file lampiran"
                    className="w-5 h-5 inline-flex items-center justify-center rounded-full hover:bg-white cursor-pointer"
                  >
                    <X className="w-3 h-3" aria-hidden="true" />
                  </button>
                </span>
              )}
              {youtubeInfo && (
                <span className="inline-flex items-center gap-1.5 bg-[#E6EFF5] border border-[#3F6885]/25 rounded-full pl-3 pr-1.5 py-1 text-xs font-medium text-[var(--text-primary)]">
                  <Link2 className="w-3 h-3 text-[#3B6984]" aria-hidden="true" />
                  <span className="max-w-[160px] truncate">{youtubeInfo.title}</span>
                  <button
                    type="button"
                    onClick={handleClearYoutube}
                    aria-label="Hapus video YouTube"
                    className="w-5 h-5 inline-flex items-center justify-center rounded-full hover:bg-white cursor-pointer"
                  >
                    <X className="w-3 h-3" aria-hidden="true" />
                  </button>
                </span>
              )}
            </div>

            {!hasActiveLesson && (
              <button
                type="button"
                onClick={() => {
                  setFormError(null);
                  onLoadSamplePreview();
                }}
                disabled={isLoading}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-matcha)] hover:text-[var(--accent-matcha-hover)] underline underline-offset-4 cursor-pointer ml-auto"
              >
                <span>Buka contoh materi lengkap (Biologi Sel)</span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Expandable Optional Attachment & YouTube Drawer (1.0s smooth expand) */}
          <AnimatePresence initial={false}>
            {showAttachmentDrawer && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 1.0, ease: EASE_FLUID }}
                className="overflow-hidden max-w-[680px] mx-auto"
              >
                <div className="spatial-card rounded-3xl p-5 space-y-4 mt-1">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label
                        htmlFor="focus-input"
                        className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5"
                      >
                        Fokus Pembahasan (opsional)
                      </label>
                      <input
                        id="focus-input"
                        type="text"
                        value={focus}
                        onChange={(e) => setFocus(e.target.value)}
                        disabled={isLoading}
                        placeholder="Misal: contoh hitungan & kisi-kisi UAS"
                        className="w-full bg-[#FAF9F5] border border-[var(--border-hairline)] rounded-xl px-3.5 min-h-[40px] py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/65 focus:border-[var(--border-focus)]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="youtube-link-input"
                        className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5"
                      >
                        Link Video YouTube (opsional)
                      </label>
                      <div className="flex gap-1.5">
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
                          placeholder="https://youtu.be/..."
                          className="flex-1 min-w-0 bg-[#FAF9F5] border border-[var(--border-hairline)] rounded-xl px-3 min-h-[40px] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/65 focus:border-[var(--border-focus)]"
                        />
                        <button
                          type="button"
                          onClick={() => void handleFetchYouTube()}
                          disabled={isLoading || isFetchingYoutube || !youtubeInput.trim()}
                          className="btn-spatial bg-[#E6EFF5] border border-[#3F6885]/20 text-xs font-semibold text-[var(--text-primary)] px-3 rounded-xl cursor-pointer disabled:opacity-50 whitespace-nowrap"
                        >
                          {isFetchingYoutube ? 'Membaca...' : 'Ambil'}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="personal-notes-textarea"
                      className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5"
                    >
                      Tempel catatan kuliah atau ringkasan dosen (opsional)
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
                      placeholder="Tempel poin-poin slide, soal tugas, atau catatanmu di sini..."
                      className="w-full bg-[#FAF9F5] border border-[var(--border-hairline)] rounded-xl px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/65 focus:border-[var(--border-focus)]"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex flex-wrap items-center gap-2.5">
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
                        className="btn-spatial inline-flex items-center gap-2 bg-[#FAF9F5] hover:bg-[#E8F0EA] border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-primary)] min-h-[40px] px-4 rounded-full cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5 text-[var(--accent-matcha)]" aria-hidden="true" />
                        <span>
                          {isParsingFile
                            ? 'Membaca isi file...'
                            : 'Unggah PPTX, Word, Excel, PDF, atau TXT'}
                        </span>
                      </label>
                    </div>
                    <span className="text-[11px] text-[var(--text-secondary)]">
                      Maks. 12 MB · PPTX, DOCX, XLSX, CSV, PDF, TXT
                    </span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {formError && (
            <p
              id="study-topic-error"
              role="alert"
              className="max-w-[680px] mx-auto text-sm text-[#9F4E34] bg-[#F5EAE6] border border-[#D47259]/40 rounded-2xl px-4 py-2.5"
            >
              {formError}
            </p>
          )}
        </form>
      </section>

      {/* 4-Column Pastel Subject Cards Grid */}
      <section aria-labelledby="subject-grid-heading" className="space-y-3">
        <div className="flex items-center justify-between px-0.5">
          <h3
            id="subject-grid-heading"
            className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]"
          >
            Pilih Cepat Mata Kuliah Populer
          </h3>
          <span className="text-xs text-[var(--text-secondary)]">
            Klik untuk isi topik otomatis
          </span>
        </div>

        <div
          data-testid="subject-cards-grid"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5"
        >
          {SUBJECT_CARDS.map((card) => {
            const Icon = card.icon;
            const isSelected = topic.trim() === card.topic;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => {
                  setTopic(card.topic);
                  setFormError(null);
                  topicInputRef.current?.focus();
                }}
                disabled={isLoading}
                data-testid={`subject-card-${card.id}`}
                className={`btn-spatial text-left rounded-2xl border p-4 space-y-2.5 cursor-pointer transition-all duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                  card.bgClass
                } ${
                  isSelected
                    ? 'ring-2 ring-[var(--accent-matcha)]/45 shadow-[0_10px_28px_-8px_rgba(74,124,89,0.22)]'
                    : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`w-9 h-9 rounded-xl inline-flex items-center justify-center ${card.iconBgClass}`}
                  >
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <ChevronRight
                    className="w-4 h-4 text-[var(--text-secondary)]"
                    aria-hidden="true"
                  />
                </div>
                <div>
                  <p className="font-serif text-[17px] font-medium text-[var(--text-primary)] leading-snug">
                    {card.subject}
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-secondary)] leading-relaxed">
                    {card.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* "Lanjutkan Belajar" — Horizontal Study Progress & Checkpoint Tracker */}
      {!hasActiveLesson &&
        !hasActiveLens &&
        studyCheckpoints.length > 0 &&
        onSelectCheckpoint && (
          <section
            aria-labelledby="continue-learning-heading"
            data-testid="lanjutkan-belajar-section"
            className="space-y-3"
          >
            <div className="flex items-center justify-between px-0.5">
              <h3
                id="continue-learning-heading"
                className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]"
              >
                Lanjutkan Belajar
              </h3>
              <span className="text-xs font-mono text-[var(--text-secondary)] tabular-nums">
                {studyCheckpoints.length} progres tersimpan
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {studyCheckpoints.slice(0, 3).map((cp) => (
                <button
                  key={cp.id}
                  type="button"
                  onClick={() => onSelectCheckpoint(cp)}
                  data-testid={`checkpoint-card-${cp.id}`}
                  className="btn-spatial spatial-card text-left rounded-2xl p-4 space-y-3 hover:border-[var(--accent-matcha)]/45 cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      {cp.subjectContext && (
                        <p className="text-[11px] font-semibold text-[var(--accent-matcha)] truncate">
                          {cp.subjectContext}
                        </p>
                      )}
                      <p className="mt-0.5 text-sm font-semibold text-[var(--text-primary)] line-clamp-1">
                        {cp.title}
                      </p>
                    </div>
                    <span className="font-mono text-xs font-semibold text-[var(--accent-matcha)] tabular-nums shrink-0 bg-[#E8F0EA] px-2 py-0.5 rounded-full">
                      {cp.progressPercent}%
                    </span>
                  </div>

                  {/* Clean Matcha Progress Bar */}
                  <div className="h-1.5 w-full rounded-full bg-[#FAF9F5] border border-[var(--border-hairline)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--accent-matcha)] transition-[width] duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)]"
                      style={{ width: `${cp.progressPercent}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                    <span className="truncate font-medium">
                      {cp.checkpointLabel}
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-[var(--accent-matcha)] font-semibold shrink-0 ml-2">
                      Lanjut
                      <ArrowRight className="w-3 h-3" aria-hidden="true" />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}
    </div>
  );
}
