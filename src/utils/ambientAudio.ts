export interface AmbientTrack {
  id: string;
  title: string;
  subtitle: string;
  durationSec: number;
  bpm: number;
  chords: number[][];
  hasRain: boolean;
}

export const AMBIENT_TRACKS: AmbientTrack[] = [
  {
    id: 'track-1',
    title: 'Kelopak Pagi',
    subtitle: 'Lo-Fi Piano Pelan · Fokus Hangat',
    durationSec: 210,
    bpm: 64,
    chords: [
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [220.0, 261.63, 329.63, 392.0], // Am7
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [196.0, 246.94, 293.66, 392.0], // G6
    ],
    hasRain: false,
  },
  {
    id: 'track-2',
    title: 'Hujan di Jendela Perpustakaan',
    subtitle: 'Rintik Hujan Lembut & Pad',
    durationSec: 240,
    bpm: 56,
    chords: [
      [220.0, 261.63, 329.63, 440.0], // Am
      [174.61, 220.0, 261.63, 349.23], // F
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [196.0, 246.94, 293.66, 349.23], // G7sus
    ],
    hasRain: true,
  },
  {
    id: 'track-3',
    title: 'Teh Hangat Pukul Sembilan',
    subtitle: 'Akustik Teduh · Santai',
    durationSec: 195,
    bpm: 68,
    chords: [
      [293.66, 369.99, 440.0, 523.25], // D7
      [246.94, 293.66, 369.99, 440.0], // Bm7
      [196.0, 246.94, 293.66, 369.99], // Gmaj7
      [220.0, 277.18, 329.63, 392.0], // A7
    ],
    hasRain: false,
  },
  {
    id: 'track-4',
    title: 'Senja di Ruang Baca',
    subtitle: 'Ambient Senar · Tenang',
    durationSec: 225,
    bpm: 54,
    chords: [
      [155.56, 196.0, 233.08, 293.66], // Ebmaj7
      [130.81, 155.56, 196.0, 233.08], // Cm7
      [207.65, 261.63, 311.13, 392.0], // Abmaj7
      [233.08, 293.66, 349.23, 415.3], // Bb7
    ],
    hasRain: false,
  },
  {
    id: 'track-5',
    title: 'Fokus Malam Tenang',
    subtitle: 'Kafe Hening & Hujan Halus',
    durationSec: 260,
    bpm: 60,
    chords: [
      [261.63, 329.63, 392.0, 587.33], // Cmaj9
      [220.0, 261.63, 329.63, 493.88], // Am9
      [146.83, 220.0, 261.63, 349.23], // Dm9
      [196.0, 246.94, 329.63, 392.0], // G13
    ],
    hasRain: true,
  },
];

export function getAdjacentTrackIndex(
  currentIndex: number,
  delta: number,
  total: number = AMBIENT_TRACKS.length
): number {
  if (total <= 0) return 0;
  return (((currentIndex + delta) % total) + total) % total;
}

export function formatTrackClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export class AmbientStudyPlayer {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private rainSource: AudioBufferSourceNode | null = null;
  private rainGain: GainNode | null = null;
  private loopTimer: number | null = null;
  private volume = 0.45;
  private step = 0;

  private ensureContext(): AudioContext | null {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;

      if (!this.ctx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.volume * 0.25;
        this.masterGain.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public setVolume(nextVol: number): void {
    this.volume = Math.max(0, Math.min(1, nextVol));
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(
        this.volume * 0.25,
        this.ctx.currentTime,
        0.08
      );
    }
  }

  private startRain(): void {
    if (!this.ctx || !this.masterGain || this.rainSource) return;
    try {
      const bufferSize = this.ctx.sampleRate * 2;
      const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < bufferSize; i += 1) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        output[i] = (b0 + b1 + b2 + white * 0.018) * 0.25;
      }

      const source = this.ctx.createBufferSource();
      source.buffer = noiseBuffer;
      source.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 620;

      const gain = this.ctx.createGain();
      gain.gain.value = 0.14;

      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      source.start();

      this.rainSource = source;
      this.rainGain = gain;
    } catch {
      // Ignore WebAudio noise buffer restriction
    }
  }

  private stopRain(): void {
    try {
      this.rainSource?.stop();
      this.rainSource?.disconnect();
    } catch {
      // Ignore
    }
    this.rainSource = null;
    this.rainGain = null;
  }

  private playChord(freqs: number[], durationSec: number): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    freqs.forEach((freq, idx) => {
      try {
        const osc = this.ctx!.createOscillator();
        const filter = this.ctx!.createBiquadFilter();
        const env = this.ctx!.createGain();

        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, now);

        filter.type = 'lowpass';
        filter.frequency.value = 780;

        env.gain.setValueAtTime(0.0001, now);
        env.gain.exponentialRampToValueAtTime(
          0.16 / Math.max(1, freqs.length),
          now + 0.35 + idx * 0.06
        );
        env.gain.exponentialRampToValueAtTime(
          0.0001,
          now + Math.max(0.8, durationSec - 0.15)
        );

        osc.connect(filter);
        filter.connect(env);
        env.connect(this.masterGain!);
        osc.start(now + idx * 0.05);
        osc.stop(now + durationSec + 0.05);
      } catch {
        // Ignore single oscillator scheduling error
      }
    });
  }

  public startTrack(trackIndex: number): void {
    this.stop();
    const ctx = this.ensureContext();
    const track = AMBIENT_TRACKS[trackIndex] ?? AMBIENT_TRACKS[0];
    if (!ctx || !track) return;

    this.step = 0;
    const beatIntervalMs = Math.round((60 / track.bpm) * 2000);

    if (track.hasRain) {
      this.startRain();
    }

    const tick = () => {
      const chord = track.chords[this.step % track.chords.length];
      this.playChord(chord, beatIntervalMs / 1000);
      this.step += 1;
    };

    tick();
    this.loopTimer = window.setInterval(tick, beatIntervalMs);
  }

  public stop(): void {
    if (this.loopTimer !== null) {
      window.clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
    this.stopRain();
  }

  public dispose(): void {
    this.stop();
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
    }
  }
}
