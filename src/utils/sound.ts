// Lightweight 8-bit chiptune Web Audio synthesizer (works cleanly on iOS Safari after first tap)

class RetroSoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'square',
    gainPeak = 0.05,
    delay = 0
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public click(): void {
    this.playTone(587.33, 0.06, 'triangle', 0.06, 0);
    this.playTone(880, 0.05, 'triangle', 0.04, 0.03);
  }

  public selectChoice(): void {
    this.playTone(523.25, 0.08, 'square', 0.035, 0);
    this.playTone(659.25, 0.09, 'square', 0.035, 0.06);
    this.playTone(783.99, 0.14, 'triangle', 0.05, 0.12);
  }

  public heartTap(level: number): void {
    const scale = [392, 440, 523.25, 587.33, 659.25];
    const freq = scale[Math.max(0, Math.min(4, level - 1))];
    this.playTone(freq, 0.11, 'triangle', 0.06, 0);
  }

  public openLetter(): void {
    const notes = [392, 493.88, 587.33, 783.99];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.14, 'triangle', 0.055, idx * 0.07);
    });
  }

  public playfulBoop(): void {
    this.playTone(349.23, 0.09, 'square', 0.03, 0);
    this.playTone(293.66, 0.12, 'square', 0.03, 0.07);
  }

  public fanfareYes(): void {
    // Cozy romantic 16-bit victory melody
    const melody: Array<[number, number, number]> = [
      [523.25, 0.12, 0],
      [659.25, 0.12, 0.11],
      [783.99, 0.14, 0.22],
      [1046.5, 0.28, 0.34],
      [880.0, 0.14, 0.56],
      [1046.5, 0.42, 0.7],
    ];
    melody.forEach(([freq, dur, delay]) => {
      this.playTone(freq, dur, 'triangle', 0.07, delay);
      this.playTone(freq / 2, dur, 'sine', 0.035, delay);
    });
  }
}

export const soundFX = new RetroSoundEngine();
