import { useEffect, useState } from 'react';
import { motion } from 'motion/react';

const EASE_FLUID = [0.16, 1, 0.3, 1] as const;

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
          `Sebentar ya ${recipientName}, lagi nyiapin rangkuman, contoh hitungan, dan peta konsep...`,
          'Lagi merangkai kisi-kisi prediksi ujian serta penjelasan hangat dari buku teks & jurnal...',
          'Lagi menyiapkan kartu hafalan, visual analogi, dan 25 latihan soal buat kamu...',
        ];

  const [msgIndex, setMsgIndex] = useState(0);

  useEffect(() => {
    setMsgIndex(0);
    const id = window.setInterval(() => {
      setMsgIndex((prev) => (prev + 1) % messages.length);
    }, 4500);
    return () => window.clearInterval(id);
  }, [mode, messages.length]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 1.0, ease: EASE_FLUID }}
      role="status"
      aria-live="polite"
      className="spatial-card rounded-3xl p-8 sm:p-12 text-center"
    >
      <div className="max-w-lg mx-auto space-y-5">
        <div className="space-y-2.5 animate-gentle-breathe">
          <div className="h-2.5 w-28 bg-[#E8F0EA] rounded-full mx-auto" />
          <div className="h-4 w-64 bg-[#E6EFF5] rounded-full mx-auto" />
          <div className="h-3 w-48 bg-[#F7F1DF] rounded-full mx-auto" />
        </div>

        <div className="pt-2 min-h-[68px]">
          <motion.p
            key={`${mode}-${msgIndex}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.0, ease: EASE_FLUID }}
            className="font-serif text-lg sm:text-xl text-[var(--text-primary)] leading-relaxed"
          >
            {messages[msgIndex]}
          </motion.p>
          {topic && (
            <p className="mt-2 text-xs text-[var(--text-secondary)]">
              {mode === 'lensa' ? `Foto: ${topic}` : `Topik: ${topic}`}
            </p>
          )}
        </div>
      </div>
    </motion.div>
  );
}
