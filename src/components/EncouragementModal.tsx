import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Mail, Pencil, X } from 'lucide-react';

interface EncouragementModalProps {
  isOpen: boolean;
  recipientName: string;
  noteText: string;
  onSaveNote: (newNote: string) => void;
  onClose: () => void;
}

const EASE_FLUID = [0.16, 1, 0.3, 1] as const;

export function EncouragementModal({
  isOpen,
  recipientName,
  noteText,
  onSaveNote,
  onClose,
}: EncouragementModalProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(noteText);

  useEffect(() => {
    setDraft(noteText);
  }, [noteText, isOpen]);

  useEffect(() => {
    if (!isOpen) {
      setIsEditing(false);
      return;
    }
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    onSaveNote(trimmed);
    setIsEditing(false);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="catatan-kecil-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.0, ease: EASE_FLUID }}
            onClick={onClose}
            className="fixed inset-0 bg-[#1F2421]/30 backdrop-blur-[4px]"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 1.0, ease: EASE_FLUID }}
            data-testid="catatan-kecil-card"
            className="relative z-10 w-full max-w-lg spatial-card rounded-3xl p-6 sm:p-8"
          >
            {/* Washi-Tape Graphic */}
            <div
              aria-hidden="true"
              data-testid="washi-tape-graphic"
              className="washi-tape-strip pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 -rotate-2 w-28 h-6 rounded-[4px] opacity-95"
            />

            <div className="flex items-start justify-between gap-4 pb-3.5 pt-1 border-b border-[var(--border-hairline)]">
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#D47259]" aria-hidden="true" />
                <h2
                  id="catatan-kecil-title"
                  className="font-serif text-xl sm:text-2xl font-medium text-[var(--text-primary)]"
                >
                  Catatan Kecil Untuk {recipientName}
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup surat penyemangat"
                className="btn-spatial inline-flex items-center justify-center min-w-[40px] min-h-[40px] -mr-2 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[#FAF9F5] cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {isEditing ? (
              <form onSubmit={handleSave} className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="edit-catatan-textarea"
                    className="block text-xs font-medium text-[var(--text-secondary)] mb-2"
                  >
                    Tulis pesan pribadi untuk menyemangati {recipientName}:
                  </label>
                  <textarea
                    id="edit-catatan-textarea"
                    rows={6}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    className="w-full paper-lined border border-[var(--border-hairline)] rounded-2xl px-5 py-3 font-serif text-base leading-[30px] text-[var(--text-primary)] focus:border-[var(--accent-matcha)] transition-colors duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)]"
                    autoFocus
                  />
                </div>
                <div className="flex flex-wrap items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setDraft(noteText);
                      setIsEditing(false);
                    }}
                    className="btn-spatial text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] min-h-[42px] px-4 py-2 rounded-full cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="btn-spatial bg-[var(--accent-matcha)] hover:bg-[var(--accent-matcha-hover)] text-white text-sm font-medium min-h-[42px] px-5 py-2 rounded-full cursor-pointer"
                  >
                    Simpan Catatan
                  </button>
                </div>
              </form>
            ) : (
              <div className="mt-5 space-y-5">
                <div className="relative paper-lined border border-[var(--border-hairline)] rounded-2xl pl-8 pr-5 py-5 overflow-hidden">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0 bottom-0 left-5 w-px bg-[#D47259]/45"
                  />
                  <p className="relative font-serif text-[17px] leading-[30px] text-[var(--text-primary)] whitespace-pre-line">
                    {noteText}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsEditing(true)}
                    className="btn-spatial inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] min-h-[40px] px-3 rounded-full cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Edit pesan ini</span>
                  </button>

                  <button
                    type="button"
                    onClick={onClose}
                    className="btn-spatial bg-[var(--accent-matcha)] hover:bg-[var(--accent-matcha-hover)] text-white text-sm font-medium min-h-[42px] px-5 py-2 rounded-full cursor-pointer"
                  >
                    Kembali Belajar
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
