class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainLevel = 0.12,
    delay = 0,
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainLevel, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playBreak(material: 'stone' | 'wood' | 'soft' = 'stone'): void {
    if (material === 'stone') {
      this.playTone(190, 85, 0.11, 'square', 0.09);
      this.playTone(340, 140, 0.06, 'triangle', 0.08, 0.02);
    } else if (material === 'wood') {
      this.playTone(260, 130, 0.09, 'triangle', 0.11);
    } else {
      this.playTone(150, 70, 0.1, 'sine', 0.12);
    }
  }

  public playPlace(): void {
    this.playTone(240, 320, 0.07, 'triangle', 0.1);
    this.playTone(160, 120, 0.05, 'sine', 0.08, 0.02);
  }

  public playJump(): void {
    this.playTone(180, 340, 0.12, 'sine', 0.07);
  }

  public playCraft(): void {
    this.playTone(440, 554, 0.1, 'triangle', 0.1);
    this.playTone(554, 659, 0.14, 'triangle', 0.1, 0.09);
  }

  public playTrade(): void {
    this.playTone(740, 880, 0.08, 'sine', 0.09);
    this.playTone(988, 1175, 0.12, 'sine', 0.09, 0.07);
  }

  public playDiscovery(): void {
    this.playTone(440, 440, 0.12, 'triangle', 0.1, 0);
    this.playTone(554.37, 554.37, 0.12, 'triangle', 0.1, 0.1);
    this.playTone(659.25, 659.25, 0.16, 'triangle', 0.11, 0.2);
    this.playTone(880, 880, 0.28, 'sine', 0.12, 0.32);
  }

  public playRestore(): void {
    this.playTone(392, 523.25, 0.14, 'sine', 0.11, 0);
    this.playTone(523.25, 659.25, 0.18, 'triangle', 0.1, 0.1);
  }

  public playWarning(): void {
    this.playTone(220, 165, 0.18, 'sawtooth', 0.07);
  }

  public playClick(): void {
    this.playTone(520, 620, 0.045, 'sine', 0.06);
  }
}

export const soundEngine = new SoundEngine();
