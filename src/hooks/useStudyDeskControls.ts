import { useCallback, useEffect, useRef, useState } from 'react';
import type { PomodoroPhase } from '../types/study';
import { playGentleChime } from '../utils/chime';
import {
  AMBIENT_TRACKS,
  AmbientStudyPlayer,
  getAdjacentTrackIndex,
} from '../utils/ambientAudio';
import {
  FOCUS_DURATION_SECONDS,
  REST_DURATION_SECONDS,
  formatTimerClock,
} from '../utils/studyLogic';

const POMODORO_DURATIONS_SEC: Record<PomodoroPhase, number> = {
  focus: FOCUS_DURATION_SECONDS,
  rest: REST_DURATION_SECONDS,
};

export function useStudyDeskControls() {
  // Pomodoro Timer State
  const [phase, setPhase] = useState<PomodoroPhase>('focus');
  const [secondsLeft, setSecondsLeft] = useState<number>(
    POMODORO_DURATIONS_SEC.focus
  );
  const [isRunning, setIsRunning] = useState(false);
  const [reminder, setReminder] = useState<string | null>(null);

  // Ambient Lo-fi Music State
  const [isPlaying, setIsPlaying] = useState(false);
  const [trackIndex, setTrackIndex] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [volume, setVolume] = useState(0.45);
  const [syncWithTimer, setSyncWithTimer] = useState(false);

  const playerRef = useRef<AmbientStudyPlayer | null>(null);
  const currentTrack = AMBIENT_TRACKS[trackIndex] ?? AMBIENT_TRACKS[0];

  // Mount Web Audio synthesizer cleanly
  useEffect(() => {
    playerRef.current = new AmbientStudyPlayer();
    return () => {
      playerRef.current?.dispose();
      playerRef.current = null;
    };
  }, []);

  useEffect(() => {
    playerRef.current?.setVolume(volume);
  }, [volume]);

  useEffect(() => {
    if (isPlaying) {
      playerRef.current?.startTrack(trackIndex);
    } else {
      playerRef.current?.stop();
    }
  }, [isPlaying, trackIndex]);

  // Auto-sync music with Pomodoro focus phase when enabled
  useEffect(() => {
    if (!syncWithTimer) return;
    if (isRunning && phase === 'focus') {
      setIsPlaying(true);
    } else {
      setIsPlaying(false);
    }
  }, [syncWithTimer, isRunning, phase]);

  // Pomodoro tick interval
  useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          playGentleChime();
          const nextPhase: PomodoroPhase = phase === 'focus' ? 'rest' : 'focus';
          setPhase(nextPhase);
          setIsRunning(false);
          setReminder(
            nextPhase === 'rest'
              ? '25 menit selesai. Tarik napas pelan dan minum air dulu ya.'
              : 'Waktu rehat selesai. Siap lanjut belajar pelan-pelan lagi?'
          );
          return POMODORO_DURATIONS_SEC[nextPhase];
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRunning, phase]);

  // Music elapsed scrubber tick
  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => {
        if (prev + 1 >= currentTrack.durationSec) {
          setTrackIndex((idx) => getAdjacentTrackIndex(idx, 1));
          return 0;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isPlaying, currentTrack.durationSec]);

  const toggleRun = useCallback(() => {
    setReminder(null);
    setIsRunning((prev) => !prev);
  }, []);

  const resetTimer = useCallback(() => {
    setIsRunning(false);
    setReminder(null);
    setSecondsLeft(POMODORO_DURATIONS_SEC[phase]);
  }, [phase]);

  const switchPhase = useCallback((next: PomodoroPhase) => {
    setPhase(next);
    setIsRunning(false);
    setReminder(null);
    setSecondsLeft(POMODORO_DURATIONS_SEC[next]);
  }, []);

  const dismissReminder = useCallback(() => {
    setReminder(null);
  }, []);

  const toggleMusic = useCallback(() => {
    setIsPlaying((prev) => !prev);
  }, []);

  const selectTrack = useCallback((idx: number) => {
    setTrackIndex(idx);
    setElapsedSec(0);
    setIsPlaying(true);
  }, []);

  const stepTrack = useCallback((delta: 1 | -1) => {
    setTrackIndex((idx) => getAdjacentTrackIndex(idx, delta));
    setElapsedSec(0);
    setIsPlaying(true);
  }, []);

  const totalDuration = POMODORO_DURATIONS_SEC[phase];
  const timerProgressRatio =
    totalDuration > 0
      ? Math.min(1, Math.max(0, (totalDuration - secondsLeft) / totalDuration))
      : 0;

  const trackProgressPct =
    currentTrack.durationSec > 0
      ? Math.min(100, Math.round((elapsedSec / currentTrack.durationSec) * 100))
      : 0;

  return {
    timer: {
      phase,
      secondsLeft,
      formattedTime: formatTimerClock(secondsLeft),
      isRunning,
      reminder,
      progressRatio: timerProgressRatio,
      toggleRun,
      reset: resetTimer,
      switchPhase,
      dismissReminder,
    },
    music: {
      isPlaying,
      trackIndex,
      currentTrack,
      elapsedSec,
      volume,
      syncWithTimer,
      progressPct: trackProgressPct,
      togglePlay: toggleMusic,
      selectTrack,
      nextTrack: () => stepTrack(1),
      prevTrack: () => stepTrack(-1),
      setVolume,
      setSyncWithTimer,
    },
  };
}

export type StudyDeskControls = ReturnType<typeof useStudyDeskControls>;
