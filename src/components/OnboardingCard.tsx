import { useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import { BookOpen, Calendar, Heart, Sparkles } from 'lucide-react';
import type { UserStudyProfile } from '../types/study';
import { getDefaultAutostartProfile } from '../utils/studyLogic';

interface OnboardingCardProps {
  initialProfile?: UserStudyProfile | null;
  onSave: (profile: UserStudyProfile) => void;
  onCancel?: () => void;
}

const EASE_FLUID = [0.16, 1, 0.3, 1] as const;

export function OnboardingCard({
  initialProfile,
  onSave,
  onCancel,
}: OnboardingCardProps) {
  const defaultProfile = getDefaultAutostartProfile();
  const [name, setName] = useState(initialProfile?.name ?? 'Ell');
  const [examDate, setExamDate] = useState(
    initialProfile?.examDate ?? defaultProfile.examDate
  );
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      setError('Boleh tulis nama panggilanmu sebentar ya?');
      return;
    }
    if (!examDate) {
      setError('Pilih perkiraan tanggal ujianmu dulu ya.');
      return;
    }
    setError(null);
    onSave({ name: cleanName, examDate });
  };

  return (
    <div className="relative z-10 min-h-dvh flex items-center justify-center px-4 py-10">
      <motion.section
        aria-labelledby="onboarding-title"
        initial={{ opacity: 0, y: 14, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 1.1, ease: EASE_FLUID }}
        className="w-full max-w-lg spatial-card rounded-3xl p-7 sm:p-10"
      >
        <div className="inline-flex items-center gap-2 rounded-full bg-[#E8F0EA] border border-[#4A7C59]/20 px-3.5 py-1.5 text-xs font-semibold text-[#3D684A] mb-5">
          <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Lembar Belajar Pribadi</span>
        </div>

        <h1
          id="onboarding-title"
          className="font-serif text-3xl sm:text-4xl font-medium text-[var(--text-primary)] leading-tight tracking-[-0.015em]"
        >
          Ruang tenang untuk memahami materi ujianmu.
        </h1>

        <p className="mt-3 text-[15.5px] leading-[1.68] text-[var(--text-secondary)]">
          Sebelum kita mulai membaca dan merangkum pelan-pelan, kenalan sebentar yuk supaya lembar belajarmu terasa lebih personal.
        </p>

        <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate>
          <div>
            <label
              htmlFor="study-name"
              className="block text-sm font-medium text-[var(--text-primary)] mb-2"
            >
              Nama panggilanmu
            </label>
            <div className="relative">
              <Sparkles
                className="w-4 h-4 text-[var(--accent-matcha)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="study-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Ell"
                className="w-full bg-[#FAF9F5] border border-[var(--border-hairline)] rounded-2xl pl-10 pr-4 min-h-[46px] py-2.5 text-base text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--border-focus)] transition-colors duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="exam-date"
              className="block text-sm font-medium text-[var(--text-primary)] mb-2"
            >
              Tanggal ujian terdekat
            </label>
            <div className="relative">
              <Calendar
                className="w-4 h-4 text-[var(--accent-matcha)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="exam-date"
                type="date"
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                className="w-full bg-[#FAF9F5] border border-[var(--border-hairline)] rounded-2xl pl-10 pr-4 min-h-[46px] py-2.5 text-base text-[var(--text-primary)] focus:border-[var(--border-focus)] transition-colors duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)]"
              />
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="text-sm text-[#9F4E34] bg-[#F5EAE6] border border-[#D47259]/35 rounded-2xl px-4 py-2.5"
            >
              {error}
            </p>
          )}

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="submit"
              className="btn-spatial flex-1 inline-flex items-center justify-center gap-2 bg-[var(--accent-matcha)] hover:bg-[var(--accent-matcha-hover)] text-white font-medium text-base min-h-[48px] px-6 py-3 rounded-full cursor-pointer"
            >
              <Heart className="w-4 h-4 fill-current" aria-hidden="true" />
              <span>
                {initialProfile ? 'Simpan Perubahan' : 'Buka Ruang Belajarku'}
              </span>
            </button>

            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="btn-spatial text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[#FAF9F5] border border-[var(--border-hairline)] min-h-[48px] px-5 py-3 rounded-full cursor-pointer"
              >
                Batal
              </button>
            )}
          </div>
        </form>
      </motion.section>
    </div>
  );
}
