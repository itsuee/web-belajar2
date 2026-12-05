import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { MessageCircle, RotateCcw, Send } from 'lucide-react';
import type { ChatMessage, StudyMood, StudyPackage } from '../types/study';
import { postStudyApi } from '../utils/apiClient';
import { MathText } from './MathText';

interface ChatAiPanelProps {
  studyPackage?: StudyPackage | null;
  mood?: StudyMood;
  embedded?: boolean;
}

const EASE_CALM = [0.22, 1, 0.36, 1] as const;

export function ChatAiPanel({
  studyPackage,
  mood = 'semangat',
  embedded = false,
}: ChatAiPanelProps) {
  const contextKey = studyPackage
    ? `lesson-${studyPackage.title}`
    : 'standalone-chat';

  const starterPrompts = studyPackage
    ? [
        `Jelaskan ulang inti "${studyPackage.title}" dengan bahasa paling santai`,
        'Bagian mana dari materi ini yang paling sering jadi jebakan ujian?',
        'Kasih contoh soal langkah demi langkah dan cara menalarnya',
      ]
    : [
        'Bantu aku pecahkan soal atau tugas yang lagi bikin bingung',
        'Jelaskan perbedaan konsep ini pakai analogi sehari-hari',
        'Buatkan langkah berpikir untuk soal hitungan ini',
      ];

  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome-1',
      role: 'assistant',
      text: studyPackage
        ? `Halo! Aku sudah membaca materi "${studyPackage.title}". Tanyakan bagian mana pun yang masih mengganjal, minta analogi baru, atau kirim soal untuk kita bahas pelan-pelan bareng ya.`
        : 'Halo! Mau tanya konsep kuliah, PR, atau soal hitungan apa sekarang? Tulis aja pertanyaanmu pelan-pelan di bawah, nanti kita pecahkan bareng.',
      suggestions: starterPrompts,
    },
  ]);

  const [draft, setDraft] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const listBottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsSending(false);
    setErrorMsg(null);
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        role: 'assistant',
        text: studyPackage
          ? `Halo! Aku siap menemani kamu memahami "${studyPackage.title}". Bagian mana yang mau dibedah lebih santai atau soal apa yang mau dipecahkan?`
          : 'Halo! Mau tanya konsep kuliah, PR, atau soal hitungan apa sekarang? Tulis pertanyaan atau soalmu di bawah, nanti kita urai langkah demi langkah.',
        suggestions: starterPrompts,
      },
    ]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contextKey]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      abortRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (messages.length > 1) {
      listBottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [messages.length]);

  const sendMessage = async (textToSend: string) => {
    const clean = textToSend.trim();
    if (!clean || isSending) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: clean,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setDraft('');
    setErrorMsg(null);
    setIsSending(true);

    try {
      const lessonContext = studyPackage
        ? {
            title: studyPackage.title,
            subjectContext: studyPackage.subjectContext,
            overviewSummary: studyPackage.overview?.bigPicture,
            notesSummary: (studyPackage.studyNotes ?? [])
              .map((n) => `${n.label}: ${n.content}`)
              .join(' | '),
            sectionsSummary: (studyPackage.sections ?? [])
              .map((s) => `${s.heading} — ${s.keyTakeaway ?? s.paragraphs[0] ?? ''}`)
              .join('\n')
              .slice(0, 2600),
          }
        : undefined;

      const data = await postStudyApi<{
        reply?: string;
        suggestions?: string[];
      }>(
        '/api/study/chat',
        {
          message: clean,
          history: messages
            .filter((m) => !m.id.startsWith('welcome-'))
            .slice(-6)
            .map((m) => ({ role: m.role, text: m.text })),
          lessonContext,
          mood,
        },
        undefined,
        { signal: controller.signal }
      );

      if (controller.signal.aborted || abortRef.current !== controller) return;

      const replyText = data.reply?.trim();
      if (!replyText) {
        throw new Error('Maaf, jawaban AI masih kosong. Coba kirim ulang sebentar lagi ya.');
      }

      const assistantMsg: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        text: replyText,
        suggestions: Array.isArray(data.suggestions) ? data.suggestions : [],
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      if (
        controller.signal.aborted ||
        (err instanceof Error && err.name === 'AbortError')
      ) {
        return;
      }
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Gagal terhubung ke teman belajar AI. Coba lagi sebentar ya.'
      );
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setIsSending(false);
      }
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(draft);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendMessage(draft);
    }
  };

  const handleResetChat = () => {
    abortRef.current?.abort();
    setIsSending(false);
    setErrorMsg(null);
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        role: 'assistant',
        text: studyPackage
          ? `Obrolan disegarkan. Ada bagian dari "${studyPackage.title}" atau soal latihan yang ingin kita bedah pelan-pelan?`
          : 'Obrolan baru siap! Tulis pertanyaan atau soal yang ingin dipecahkan di bawah ya.',
        suggestions: starterPrompts,
      },
    ]);
  };

  return (
    <section
      aria-label="Tanya AI Teman Belajar"
      className={
        embedded
          ? 'space-y-4'
          : 'bg-[#FFFDFB] border border-[#E5D6D3] rounded-xl p-4 sm:p-6 space-y-5'
      }
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-[#F0E6E4]">
        <div className="flex items-start gap-2.5 min-w-0">
          <MessageCircle
            className="w-5 h-5 text-[#B36274] shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div>
            <h2 className="font-serif text-xl sm:text-2xl font-medium text-[#2D2627]">
              Tanya AI · Teman Diskusi Belajar
            </h2>
            <p className="text-xs sm:text-sm text-[#756769]">
              {studyPackage
                ? `Terhubung dengan materi "${studyPackage.title}" — tanya konsep atau pecahkan soal apa saja.`
                : 'Tulis soal, rumus, atau konsep yang masih bikin bingung untuk dibahas langkah demi langkah.'}
            </p>
          </div>
        </div>

        {messages.length > 1 && (
          <button
            type="button"
            onClick={handleResetChat}
            className="btn-editorial inline-flex items-center gap-1.5 text-xs font-medium text-[#756769] hover:text-[#2D2627] bg-[#F7EFEF] border border-[#E5D6D3] min-h-[38px] px-3 py-1.5 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Obrolan Baru</span>
          </button>
        )}
      </div>

      {/* Message Feed */}
      <div className="space-y-4 max-h-[460px] overflow-y-auto pr-1">
        <AnimatePresence initial={false}>
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.32, ease: EASE_CALM }}
                className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} space-y-2`}
              >
                <div
                  className={`max-w-[92%] sm:max-w-[82%] rounded-xl px-4 py-3 text-sm sm:text-[15px] leading-relaxed whitespace-pre-line ${
                    isUser
                      ? 'bg-[#B36274] text-[#FFFDFB]'
                      : 'bg-[#F7EFEF] border border-[#E5D6D3] text-[#2D2627]'
                  }`}
                >
                  <MathText text={msg.text} />
                </div>

                {!isUser && msg.suggestions && msg.suggestions.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 max-w-[92%] sm:max-w-[85%]">
                    {msg.suggestions.map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        disabled={isSending}
                        onClick={() => void sendMessage(suggestion)}
                        className="btn-editorial text-left text-xs text-[#9E5162] hover:text-[#2D2627] bg-[#FAF5F4] hover:bg-[#F7EFEF] border border-[#E5D6D3] rounded-lg px-3 py-2 cursor-pointer disabled:opacity-50"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>

        {isSending && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="inline-flex items-center gap-2 bg-[#F7EFEF] border border-[#E5D6D3] rounded-xl px-4 py-3 text-xs text-[#756769]"
          >
            <span className="animate-pulse-soft-dot w-2 h-2 rounded-full bg-[#B36274]" />
            <span>Sebentar ya, lagi menyusun penjelasan yang paling gampang dipahami...</span>
          </motion.div>
        )}

        <div ref={listBottomRef} />
      </div>

      {errorMsg && (
        <p
          role="alert"
          className="text-xs sm:text-sm text-[#9E5162] bg-[#F7EFEF] border border-[#C97A7E]/50 rounded-lg px-4 py-2.5"
        >
          {errorMsg}
        </p>
      )}

      {/* Input Composer */}
      <form onSubmit={handleSubmit} className="space-y-2.5 pt-2.5 border-t border-[#F0E6E4]">
        <label htmlFor="study-chat-input" className="sr-only">
          Tulis pertanyaan atau soal untuk dibahas AI
        </label>
        <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-end">
          <textarea
            id="study-chat-input"
            rows={2}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isSending}
            placeholder="Tanya konsep yang belum paham atau tempel soalmu di sini... (Enter untuk kirim)"
            className="flex-1 bg-[#FAF5F4] border border-[#E5D6D3] rounded-lg px-4 py-3 text-sm text-[#2D2627] placeholder:text-[#756769]/65 focus:border-[#B36274] transition-colors duration-250 resize-y min-h-[52px]"
          />
          <button
            type="submit"
            disabled={isSending || !draft.trim()}
            className="btn-editorial inline-flex items-center justify-center gap-2 bg-[#B36274] hover:bg-[#9E5162] disabled:opacity-55 text-[#FFFDFB] text-sm font-medium min-h-[48px] px-5 py-2.5 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span>{isSending ? 'Menjawab...' : 'Kirim'}</span>
          </button>
        </div>
      </form>
    </section>
  );
}
