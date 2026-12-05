import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';

const EASE_CALM = [0.22, 1, 0.36, 1] as const;

export function StudyLoadingState({
  topic,
  mode = 'materi',
  recipientName = 'Ell',
}: {
  topic: string;
  mode?: 'materi' | 'lensa';
  recipientName?: string;
}) {
  const messages =
    mode === 'lensa'
      ? [
          `Sebentar ya ${recipientName}, lagi membaca tulisan, angka, dan rumus dari fotomu...`,
          'Lagi menyusun alur logika berpikirnya pelan-pelan supaya gampang nyambung...',
          'Lagi menyiapkan jawaban lengkap beserta analogi sehari-hari buat kamu...',
        ]
      : [
          `Sebentar ya ${recipientName}, lagi nyiapin rangkuman, contoh, sama animasi biar gampang kebayang...`,
          'Lagi merangkai penjelasan hangat dari buku teks, jurnal, dan majalah supaya enak dibaca...',
          'Lagi menyiapkan kartu hafalan, visual analogi, dan 25 latihan soal buat kamu...',
        ];

  const [msgIndex, setMsgIndex] = useState(0);

  useEffect(() => {
    setMsgIndex(0);
    const id = window.setInterval(() => {
      setMsgIndex((prev) => (prev + 1) % messages.length);
    }, 4200);
    return () => window.clearInterval(id);
  }, [mode, messages.length]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 6 }}
      transition={{ duration: 0.45, ease: EASE_CALM }}
      role="status"
      aria-live="polite"
      className="bg-[#FFFDFB] border border-[#E5D6D3] rounded-xl p-8 sm:p-12 text-center"
    >
      <div className="max-w-lg mx-auto space-y-5">
        <div className="space-y-2.5 animate-gentle-breathe">
          <div className="h-2.5 w-28 bg-[#F0E6E4] rounded mx-auto" />
          <div className="h-4 w-64 bg-[#E5D6D3] rounded mx-auto" />
          <div className="h-3 w-48 bg-[#F0E6E4] rounded mx-auto" />
        </div>

        <div className="pt-2 min-h-[64px]">
          <AnimatePresence mode="wait">
            <motion.p
              key={`${mode}-${msgIndex}`}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.35, ease: EASE_CALM }}
              className="font-serif text-lg sm:text-xl text-[#2D2627] leading-relaxed"
            >
              {messages[msgIndex]}
            </motion.p>
          </AnimatePresence>
          {topic && (
            <p className="mt-2 text-xs text-[#756769]">
              {mode === 'lensa' ? `Foto: ${topic}` : `Topik: ${topic}`}
            </p>
          )}
        </div>
      </div>
    </motion.div>
  );
}
