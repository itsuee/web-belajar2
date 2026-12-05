import { Mail, Music, Pause, Play, RotateCcw, SkipForward } from 'lucide-react';
import type { StudyDeskControls } from '../hooks/useStudyDeskControls';

interface DockedMiniControlsProps {
  desk: StudyDeskControls;
  hasUnreadLetter: boolean;
  onOpenLetter: () => void;
}

export function DockedMiniControls({
  desk,
  hasUnreadLetter,
  onOpenLetter,
}: DockedMiniControlsProps) {
  const { timer, music } = desk;
  const r = 14;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - timer.progressRatio);

  return (
    <section
      aria-label="Kontrol Cepat Meja Belajar"
      data-testid="docked-mini-controls"
      className="bg-[#F7EFEF] border border-[#E5D6D3] rounded-xl p-3.5 space-y-2.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Mini Pomodoro Ring + Transport */}
        <div className="flex items-center gap-2">
          <div className="relative w-9 h-9 shrink-0 flex items-center justify-center">
            <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90" aria-hidden="true">
              <circle
                cx="18"
                cy="18"
                r={r}
                fill="#FFFDFB"
                stroke="#E5D6D3"
                strokeWidth="2.4"
              />
              <circle
                cx="18"
                cy="18"
                r={r}
                fill="none"
                stroke={timer.phase === 'focus' ? '#B36274' : '#5C7A6B'}
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeDasharray={circ}
                strokeDashoffset={offset}
              />
            </svg>
          </div>
          <div>
            <button
              type="button"
              onClick={() =>
                timer.switchPhase(timer.phase === 'focus' ? 'rest' : 'focus')
              }
              className="text-[11px] font-medium text-[#756769] hover:text-[#2D2627] block leading-none cursor-pointer"
            >
              {timer.phase === 'focus' ? 'Fokus' : 'Istirahat'}
            </button>
            <span className="font-mono text-sm font-semibold text-[#2D2627] tabular-nums">
              {timer.formattedTime}
            </span>
          </div>

          <button
            type="button"
            onClick={timer.toggleRun}
            aria-label={timer.isRunning ? 'Jeda timer' : 'Mulai timer'}
            className="btn-editorial inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#B36274] hover:bg-[#9E5162] text-[#FFFDFB] cursor-pointer ml-1"
          >
            {timer.isRunning ? (
              <Pause className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Play className="w-3.5 h-3.5 ml-0.5" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={timer.reset}
            aria-label="Reset timer"
            className="btn-editorial inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#FFFDFB] border border-[#E5D6D3] text-[#756769] hover:text-[#2D2627] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Mini Catatan Kecil Trigger */}
        <button
          type="button"
          onClick={onOpenLetter}
          aria-label="Buka Catatan Kecil"
          className="btn-editorial inline-flex items-center gap-1.5 bg-[#FFFDFB] hover:bg-[#FAF5F4] border border-[#E5D6D3] text-[#2D2627] text-xs font-medium min-h-[34px] px-2.5 rounded-lg cursor-pointer"
        >
          <Mail className="w-3.5 h-3.5 text-[#B36274]" aria-hidden="true" />
          <span>Catatan</span>
          {hasUnreadLetter && (
            <span className="animate-pulse-soft-dot w-1.5 h-1.5 rounded-full bg-[#B36274]" />
          )}
        </button>
      </div>

      {/* Mini Musik Fokus Row */}
      <div className="pt-2 border-t border-[#E5D6D3] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {music.isPlaying ? (
            <div aria-hidden="true" className="flex items-end gap-[2px] h-3 shrink-0">
              <span className="animate-eq-bar w-[2px] h-3 rounded-full bg-[#B36274]" />
              <span
                className="animate-eq-bar w-[2px] h-3 rounded-full bg-[#B36274]"
                style={{ animationDelay: '200ms' }}
              />
              <span
                className="animate-eq-bar w-[2px] h-3 rounded-full bg-[#B36274]"
                style={{ animationDelay: '400ms' }}
              />
            </div>
          ) : (
            <Music className="w-3.5 h-3.5 text-[#B36274] shrink-0" aria-hidden="true" />
          )}
          <span className="text-xs text-[#2D2627] truncate">
            {music.currentTrack.title}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={music.togglePlay}
            aria-label={music.isPlaying ? 'Jeda musik' : 'Putar musik'}
            className="btn-editorial inline-flex items-center justify-center w-7 h-7 rounded-md bg-[#FFFDFB] border border-[#E5D6D3] text-[#B36274] cursor-pointer"
          >
            {music.isPlaying ? (
              <Pause className="w-3 h-3" aria-hidden="true" />
            ) : (
              <Play className="w-3 h-3 ml-0.5" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={music.nextTrack}
            aria-label="Lagu berikutnya"
            className="btn-editorial inline-flex items-center justify-center w-7 h-7 rounded-md bg-[#FFFDFB] border border-[#E5D6D3] text-[#756769] hover:text-[#2D2627] cursor-pointer"
          >
            <SkipForward className="w-3 h-3" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
