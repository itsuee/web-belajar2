import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import { motion } from 'motion/react';
import { FileText, Paperclip, Send, Sparkles, X } from 'lucide-react';
import type {
  ChatMessage,
  NoteAttachment,
  StudyMood,
  StudyPackage,
} from '../types/study';
import { postStudyApi } from '../utils/apiClient';
import { parseStudyDocumentFile } from '../utils/documentParser';
import { MathText } from './MathText';

interface ChatAiPanelProps {
  studyPackage?: StudyPackage | null;
  mood?: StudyMood;
  embedded?: boolean;
}

const EASE_FLUID = [0.16, 1, 0.3, 1] as const;

export function ChatAiPanel({
  studyPackage = null,
  mood = 'semangat',
  embedded = false,
}: ChatAiPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome',
      role: 'assistant',
      text: studyPackage
        ? `Hai! Ada bagian dari materi ${studyPackage.title} yang masih bikin ragu atau soal latihan yang ingin kita bedah pelan-pelan? Tulis atau unggah file soalnya di sini ya.`
        : 'Hai! Mau tanya konsep kuliah, memecahkan soal yang bikin bingung, atau diskusi materi apa hari ini? Aku siap bantu jelaskan pelan-pelan sampai paham.',
    },
  ]);
  const [input, setInput] = useState('');
  const [attachment, setAttachment] = useState<NoteAttachment | null>(null);
  const [isParsingFile, setIsParsingFile] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages.length, isSending]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const handleAttachFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    setIsParsingFile(true);
    try {
      const parsed = await parseStudyDocumentFile(file);
      setAttachment(parsed);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Lampiran file belum berhasil dibaca.'
      );
    } finally {
      setIsParsingFile(false);
      e.target.value = '';
    }
  };

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    if (isSending || isParsingFile) return;

    const cleanQuestion = input.trim();
    if (!cleanQuestion && !attachment) {
      setError('Tulis pertanyaanmu atau lampirkan file dulu ya.');
      return;
    }

    const activeAttachment = attachment;
    const userDisplayText = cleanQuestion
      ? activeAttachment
        ? `${cleanQuestion}\n[Lampiran: ${activeAttachment.fileName}]`
        : cleanQuestion
      : `Tolong bantu jelaskan atau pecahkan isi lampiran: ${activeAttachment?.fileName}`;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: userDisplayText,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setAttachment(null);
    setError(null);
    setIsSending(true);

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    const lessonContext = studyPackage
      ? [
          `Topik Aktif: ${studyPackage.title}`,
          studyPackage.overview?.bigPicture
            ? `Gambaran Umum: ${studyPackage.overview.bigPicture}`
            : '',
          studyPackage.sections
            .slice(0, 3)
            .map((s) => `${s.heading}: ${s.keyTakeaway || s.paragraphs[0] || ''}`)
            .join('\n'),
        ]
          .filter(Boolean)
          .join('\n')
      : undefined;

    try {
      const data = await postStudyApi<{ reply?: string }>(
        '/api/study/chat',
        {
          question: cleanQuestion || userDisplayText,
          lessonContext,
          history: nextHistory.slice(-10).map((m) => ({
            role: m.role,
            text: m.text,
          })),
          notesText: activeAttachment?.textContent,
          fileBase64: activeAttachment?.base64Data,
          fileMimeType: activeAttachment?.mimeType,
          fileName: activeAttachment?.fileName,
          mood,
        },
        undefined,
        { signal: controller.signal }
      );

      if (controller.signal.aborted) return;

      if (!data.reply || !data.reply.trim()) {
        throw new Error('Maaf, jawaban AI belum diterima. Coba kirim ulang ya.');
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          text: data.reply!.trim(),
        },
      ]);
    } catch (err) {
      if (
        controller.signal.aborted ||
        (err instanceof Error && err.name === 'AbortError')
      ) {
        return;
      }
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal terhubung ke Chat AI. Coba sebentar lagi ya.'
      );
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
        setIsSending(false);
      }
    }
  };

  const quickPrompts = studyPackage
    ? [
        `Jelaskan bagian paling sulit dari ${studyPackage.title}`,
        'Kasih contoh soal dan langkah mengerjakannya',
        'Buatkan jembatan keledai biar cepat hafal',
      ]
    : [
        'Bantu pecahkan soal langkah demi langkah',
        'Jelaskan konsep yang sering keluar di ujian',
        'Kasih trik menghafal rumus dengan logika',
      ];

  return (
    <section
      aria-labelledby="chat-ai-heading"
      data-testid="chat-ai-panel"
      className={
        embedded
          ? 'space-y-4'
          : 'spatial-card rounded-3xl p-5 sm:p-8 space-y-5'
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-hairline)]">
        <div className="flex items-center gap-2">
          <Sparkles
            className="w-4 h-4 text-[var(--accent-matcha)]"
            aria-hidden="true"
          />
          <h2
            id="chat-ai-heading"
            className="font-serif text-xl sm:text-2xl font-medium text-[var(--text-primary)]"
          >
            Chat Belajar &amp; Pemecah Masalah AI
          </h2>
        </div>
        {studyPackage && (
          <span className="font-mono text-[11px] font-medium text-[#3D684A] bg-[#E8F0EA] border border-[#4A7C59]/25 rounded-full px-3 py-1 truncate max-w-[260px]">
            Konteks: {studyPackage.title}
          </span>
        )}
      </div>

      {/* Chat Messages Thread */}
      <div className="bg-[#FAF9F5] border border-[var(--border-hairline)] rounded-2xl p-4 sm:p-5 space-y-3.5 max-h-[420px] overflow-y-auto">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1.0, ease: EASE_FLUID }}
              className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  isUser
                    ? 'bg-[var(--accent-matcha)] text-white whitespace-pre-line'
                    : 'bg-white border border-[var(--border-hairline)] text-[var(--text-primary)]'
                }`}
              >
                <p
                  className={`text-[11px] font-semibold mb-1 ${
                    isUser ? 'text-white/80' : 'text-[var(--accent-matcha)]'
                  }`}
                >
                  {isUser ? 'Kamu' : 'Tutor Belajar'}
                </p>
                <div className="space-y-2">
                  {msg.text.split(/\n{2,}/).map((block, bIdx) => (
                    <div key={bIdx}>
                      <MathText text={block} />
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          );
        })}

        {isSending && (
          <div className="flex justify-start">
            <div className="bg-white border border-[var(--border-hairline)] rounded-2xl px-4 py-3 text-xs text-[var(--text-secondary)] animate-gentle-breathe">
              Sedang memikirkan penjelasan yang paling mudah dipahami...
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Quick Prompt Chips */}
      <div className="flex flex-wrap gap-2">
        {quickPrompts.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => setInput(prompt)}
            disabled={isSending}
            className="sticker-pill inline-flex items-center bg-[#FAF9F5] hover:bg-[#E8F0EA] border border-[var(--border-hairline)] rounded-full px-3.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Attachment Indicator */}
      {attachment && (
        <div className="inline-flex items-center gap-2 bg-[#E8F0EA] border border-[#4A7C59]/25 rounded-full pl-3.5 pr-1.5 py-1.5 text-xs text-[var(--text-primary)]">
          <FileText
            className="w-3.5 h-3.5 text-[var(--accent-matcha)]"
            aria-hidden="true"
          />
          <span className="max-w-[220px] truncate font-medium">
            {attachment.fileName}
          </span>
          <button
            type="button"
            onClick={() => setAttachment(null)}
            aria-label="Hapus lampiran chat"
            className="inline-flex items-center justify-center w-6 h-6 text-[var(--text-secondary)] hover:text-[#A64D37] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {error && (
        <p
          role="alert"
          className="text-xs text-[#A64D37] bg-[#F5EAE6] border border-[#D47259]/40 rounded-2xl px-3.5 py-2"
        >
          {error}
        </p>
      )}

      {/* Composer Bar */}
      <form onSubmit={handleSend} className="flex flex-col sm:flex-row gap-2.5">
        <input
          ref={fileInputRef}
          id="chat-attachment-upload"
          type="file"
          accept=".pdf,.pptx,.docx,.xlsx,.csv,.txt,image/*"
          onChange={(e) => void handleAttachFile(e)}
          className="sr-only"
        />

        <div className="flex flex-1 items-center gap-2 bg-[#FAF9F5] border border-[var(--border-hairline)] rounded-full px-3 py-1.5 focus-within:border-[var(--accent-matcha)] transition-colors duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)]">
          <label
            htmlFor="chat-attachment-upload"
            title="Lampirkan PPTX, Word, Excel, PDF, atau Foto Soal"
            className="inline-flex items-center justify-center min-w-[36px] min-h-[36px] text-[var(--accent-matcha)] hover:bg-[#E8F0EA] rounded-full cursor-pointer transition-colors"
          >
            <Paperclip className="w-4 h-4" aria-hidden="true" />
            <span className="sr-only">Lampirkan file atau gambar</span>
          </label>

          <input
            type="text"
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              if (error) setError(null);
            }}
            disabled={isSending || isParsingFile}
            placeholder={
              isParsingFile
                ? 'Membaca isi lampiran...'
                : 'Tanyakan soal yang bikin bingung atau minta contoh tambahan...'
            }
            className="flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/65 focus:outline-none min-h-[36px]"
          />
        </div>

        <button
          type="submit"
          disabled={isSending || isParsingFile}
          className="btn-spatial inline-flex items-center justify-center gap-2 bg-[var(--accent-matcha)] hover:bg-[var(--accent-matcha-hover)] text-white disabled:opacity-60 text-sm font-medium min-h-[46px] px-5 py-2 rounded-full cursor-pointer whitespace-nowrap"
        >
          <Send className="w-4 h-4" aria-hidden="true" />
          <span>{isSending ? 'Mengirim...' : 'Kirim'}</span>
        </button>
      </form>
    </section>
  );
}
