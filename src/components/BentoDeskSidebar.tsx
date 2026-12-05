import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronDown,
  Mail,
  Music,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Volume2,
  X,
} from 'lucide-react';
import type { StudyBuddyMode } from '../types/study';
import type { StudyDeskControls } from '../hooks/useStudyDeskControls';
import { AMBIENT_TRACKS, formatTrackClock } from '../utils/ambientAudio';
import { CozyStudyBuddy } from './CozyStudyBuddy';

interface BentoDeskSidebarProps {
  desk: StudyDeskControls;
  buddyMode: StudyBuddyMode;
  recipientName: string;
  notePreview: string;
  hasUnreadLetter: boolean;
  onOpenLetter: () => void;
}

const EASE_CALM = [0.22, 1, 0.36, 1] as const;

export function BentoDeskSidebar({
  desk,
  buddyMode,
  recipientName,
  notePreview,
  hasUnreadLetter,
  onOpenLetter,
}: BentoDeskSidebarProps) {
  const [showPlaylist, setShowPlaylist] = useState(false);

  const { timer, music } = desk;
  const ringRadius = 31;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - timer.progressRatio);

  return (
    <aside
      aria-label="Meja Belajar Samping"
      className="space-y-4"
    >
      {/* 1. Pomodoro Timer Card */}
      <section
        aria-label="Timer Fokus Pomodoro"
        data-testid="bento-pomodoro-card"
        className="bg-[#F7EFEF] border border-[#E5D6D3] rounded-xl p-4 sm:p-5"
      >
        <div className="flex items-center justify-between gap-2 mb-3">
          <div
            role="group"
            aria-label="Mode timer"
            className="inline-flex bg-[#FFFDFB] border border-[#E5D6D3] rounded-lg p-0.5"
          >
            <button
              type="button"
              onClick={() => timer.switchPhase('focus')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                timer.phase === 'focus'
                  ? 'bg-[#B36274] text-[#FFFDFB]'
                  : 'text-[#756769] hover:text-[#2D2627]'
              }`}
            >
              Fokus
            </button>
            <button
              type="button"
              onClick={() => timer.switchPhase('rest')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                timer.phase === 'rest'
                  ? 'bg-[#5C7A6B] text-[#FFFDFB]'
                  : 'text-[#756769] hover:text-[#2D2627]'
              }`}
            >
              Istirahat
            </button>
          </div>

          <span className="text-[11px] font-medium text-[#756769]">
            {timer.phase === 'focus' ? '25 menit fokus' : '5 menit rehat'}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3">
          {/* Thin SVG Circular Progress Ring + Clock */}
          <div className="flex items-center gap-3.5">
            <div className="relative w-[76px] h-[76px] shrink-0 flex items-center justify-center">
              <svg
                viewBox="0 0 76 76"
                className="w-full h-full -rotate-90"
                aria-hidden="true"
              >
                <circle
                  cx="38"
                  cy="38"
                  r={ringRadius}
                  fill="#FFFDFB"
                  stroke="#E5D6D3"
                  strokeWidth="3"
                />
                <circle
                  cx="38"
                  cy="38"
                  r={ringRadius}
                  fill="none"
                  stroke={timer.phase === 'focus' ? '#B36274' : '#5C7A6B'}
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="transition-[stroke-dashoffset] duration-700 ease-linear"
                />
              </svg>
              <span
                data-testid="pomodoro-clock"
                className="absolute font-mono text-sm font-semibold text-[#2D2627] tabular-nums"
              >
                {timer.formattedTime}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={timer.toggleRun}
                aria-label={timer.isRunning ? 'Jeda timer' : 'Mulai timer'}
                className="btn-editorial inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#B36274] hover:bg-[#9E5162] text-[#FFFDFB] cursor-pointer"
              >
                {timer.isRunning ? (
                  <Pause className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Play className="w-4 h-4 ml-0.5" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                onClick={timer.reset}
                aria-label="Ulangi timer"
                className="btn-editorial inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#FFFDFB] hover:bg-[#FAF5F4] border border-[#E5D6D3] text-[#756769] hover:text-[#2D2627] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <CozyStudyBuddy mode={buddyMode} compact showLabel={false} />
        </div>

        <AnimatePresence>
          {timer.reminder && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.28, ease: EASE_CALM }}
              role="status"
              aria-live="polite"
              className="mt-3 pt-2.5 border-t border-[#E5D6D3] flex items-start justify-between gap-2 text-xs text-[#2D2627]"
            >
              <span>{timer.reminder}</span>
              <button
                type="button"
                onClick={timer.dismissReminder}
                aria-label="Tutup pengingat timer"
                className="text-[#756769] hover:text-[#2D2627] p-0.5 cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* 2. Musik Fokus Card */}
      <section
        aria-label="Pemutar Musik Fokus"
        data-testid="bento-music-card"
        className="bg-[#F7EFEF] border border-[#E5D6D3] rounded-xl p-4 sm:p-5 space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#FFFDFB] border border-[#E5D6D3] flex items-center justify-center shrink-0">
              {music.isPlaying ? (
                <div
                  aria-hidden="true"
                  data-testid="music-equalizer"
                  className="flex items-end gap-[2px] h-3.5"
                >
                  <span
                    className="animate-eq-bar w-[2.5px] h-3.5 rounded-full bg-[#B36274]"
                    style={{ animationDelay: '0ms' }}
                  />
                  <span
                    className="animate-eq-bar w-[2.5px] h-3.5 rounded-full bg-[#B36274]"
                    style={{ animationDelay: '220ms' }}
                  />
                  <span
                    className="animate-eq-bar w-[2.5px] h-3.5 rounded-full bg-[#B36274]"
                    style={{ animationDelay: '440ms' }}
                  />
                </div>
              ) : (
                <Music className="w-4 h-4 text-[#B36274]" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-[#B36274]">
                {music.isPlaying ? 'Musik Fokus · Diputar' : 'Musik Fokus'}
              </p>
              <p className="font-serif text-[15px] font-medium text-[#2D2627] truncate">
                {music.currentTrack.title}
              </p>
            </div>
          </div>

          {/* Transport Controls */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={music.prevTrack}
              aria-label="Lagu sebelumnya"
              className="btn-editorial inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#756769] hover:text-[#2D2627] hover:bg-[#FFFDFB] cursor-pointer"
            >
              <SkipBack className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={music.togglePlay}
              aria-label={music.isPlaying ? 'Jeda musik fokus' : 'Putar musik fokus'}
              className="btn-editorial inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#B36274] hover:bg-[#9E5162] text-[#FFFDFB] cursor-pointer"
            >
              {music.isPlaying ? (
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Play className="w-3.5 h-3.5 ml-0.5" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={music.nextTrack}
              aria-label="Lagu berikutnya"
              className="btn-editorial inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#756769] hover:text-[#2D2627] hover:bg-[#FFFDFB] cursor-pointer"
            >
              <SkipForward className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Thin Scrubber + Subtitle */}
        <div className="space-y-1">
          <div className="h-1 w-full bg-[#E5D6D3] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#B36274] transition-[width] duration-700 ease-linear"
              style={{ width: `${music.progressPct}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-[#756769]">
            <span className="truncate pr-2">{music.currentTrack.subtitle}</span>
            <button
              type="button"
              onClick={() => setShowPlaylist((p) => !p)}
              aria-expanded={showPlaylist}
              className="inline-flex items-center gap-1 font-medium text-[#B36274] hover:text-[#9E5162] cursor-pointer shrink-0"
            >
              <span>Daftar Lagu</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-250 ${
                  showPlaylist ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>

        <AnimatePresence>
          {showPlaylist && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.28, ease: EASE_CALM }}
              className="overflow-hidden border-t border-[#E5D6D3] pt-2.5 space-y-2.5"
            >
              <div className="flex items-center gap-2">
                <Volume2 className="w-3.5 h-3.5 text-[#756769] shrink-0" aria-hidden="true" />
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={music.volume}
                  aria-label="Volume musik fokus"
                  onChange={(e) => music.setVolume(Number(e.target.value))}
                  className="w-full accent-[#B36274] cursor-pointer"
                />
              </div>

              <label className="flex items-center gap-2 text-[11px] text-[#756769] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={music.syncWithTimer}
                  onChange={(e) => music.setSyncWithTimer(e.target.checked)}
                  className="accent-[#B36274] rounded cursor-pointer"
                />
                <span>Otomatis putar saat timer Fokus berjalan</span>
              </label>

              <div className="space-y-1 max-h-32 overflow-y-auto">
                {AMBIENT_TRACKS.map((track, idx) => {
                  const active = idx === music.trackIndex;
                  return (
                    <button
                      key={track.id}
                      type="button"
                      onClick={() => music.selectTrack(idx)}
                      className={`w-full text-left flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md text-xs transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#FFFDFB] border border-[#E5D6D3] text-[#2D2627] font-medium'
                          : 'text-[#756769] hover:bg-[#FFFDFB]/70 hover:text-[#2D2627]'
                      }`}
                    >
                      <span className="truncate">
                        {idx + 1}. {track.title}
                      </span>
                      <span className="font-mono text-[11px] tabular-nums shrink-0">
                        {formatTrackClock(track.durationSec)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* 3. Catatan Kecil Card (Stationery Envelope) */}
      <button
        type="button"
        onClick={onOpenLetter}
        data-testid="catatan-kecil-btn"
        className="btn-editorial w-full text-left bg-[#F7EFEF] hover:bg-[#F4E6E8]/75 border border-[#E5D6D3] rounded-xl p-4 sm:p-5 cursor-pointer group"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-[#FFFDFB] border border-[#E5D6D3] flex items-center justify-center shrink-0">
              <Mail className="w-4 h-4 text-[#B36274]" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-serif text-base font-medium text-[#2D2627]">
                  Catatan Kecil
                </span>
                {hasUnreadLetter && (
                  <span
                    data-testid="unread-note-dot"
                    aria-label="Ada catatan belum dibaca"
                    className="animate-pulse-soft-dot w-2 h-2 rounded-full bg-[#B36274] shrink-0"
                  />
                )}
              </div>
              <p className="text-[11px] text-[#756769]">
                Titipan semangat untuk {recipientName}
              </p>
            </div>
          </div>

          <span className="text-xs font-medium text-[#B36274] group-hover:text-[#9E5162] shrink-0">
            Buka
          </span>
        </div>

        <p className="mt-2.5 text-xs text-[#756769] leading-relaxed line-clamp-2 italic font-serif">
          “{notePreview}”
        </p>
      </button>
    </aside>
  );
}
