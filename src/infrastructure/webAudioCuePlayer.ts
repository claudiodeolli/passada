import type { CuePlayer } from '../application/ports';

interface Tone {
  readonly frequency: number;
  readonly seconds: number;
  readonly delay?: number;
}

const COUNTDOWN: readonly Tone[] = [{ frequency: 660, seconds: 0.12 }];
const FASTER: readonly Tone[] = [{ frequency: 880, seconds: 0.18 }, { frequency: 1320, seconds: 0.4, delay: 0.2 }];
const SLOWER: readonly Tone[] = [{ frequency: 880, seconds: 0.18 }, { frequency: 520, seconds: 0.4, delay: 0.2 }];
const FINISH: readonly Tone[] = [
  { frequency: 660, seconds: 0.2 }, { frequency: 880, seconds: 0.2, delay: 0.22 }, { frequency: 1320, seconds: 0.6, delay: 0.44 },
];
const VOLUME = 0.5;
const SILENCE = 0.001;
const SPEECH_LANGUAGE = 'pt-BR';

export class WebAudioCuePlayer implements CuePlayer {
  private context: AudioContext | null = null;

  /** iOS only allows sound after a tap, so this must run inside a user gesture. */
  unlock(): void {
    this.mixWithMusic();
    this.context ??= new AudioContext();
    this.resumeContext(this.context);
  }

  countdown(): void {
    this.play(COUNTDOWN);
  }

  segmentChange(isFaster: boolean): void {
    this.play(isFaster ? FASTER : SLOWER);
  }

  finish(): void {
    this.play(FINISH);
  }

  speak(text: string): void {
    if (!('speechSynthesis' in window)) return;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = SPEECH_LANGUAGE;
    speechSynthesis.cancel();
    speechSynthesis.speak(utterance);
  }

  private mixWithMusic(): void {
    const { audioSession } = navigator as Navigator & { audioSession?: { type: string } };
    if (audioSession) audioSession.type = 'transient';
  }

  private resumeContext(context: AudioContext): void {
    if (context.state === 'running') return;
    context.resume().catch((error: unknown) => console.warn('Audio is still locked', error));
  }

  private play(tones: readonly Tone[]): void {
    const { context } = this;
    if (!context) return;
    this.resumeContext(context);
    tones.forEach((tone) => this.schedule(context, tone));
  }

  private schedule(context: AudioContext, { frequency, seconds, delay = 0 }: Tone): void {
    const startsAt = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(VOLUME, startsAt);
    gain.gain.exponentialRampToValueAtTime(SILENCE, startsAt + seconds);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(startsAt);
    oscillator.stop(startsAt + seconds);
  }
}
