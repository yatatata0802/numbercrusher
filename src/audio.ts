/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

class SoundSynth {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;

  constructor() {
    // Initialized lazily on first user interaction
  }

  private init() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      try {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        this.ctx = new AudioContextClass();
      } catch (e) {
        console.warn("Web Audio API not supported in this browser.", e);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  setMute(mute: boolean) {
    this.isMuted = mute;
  }

  getMute(): boolean {
    return this.isMuted;
  }

  private playTone(
    freq: number,
    type: OscillatorType,
    duration: number,
    startTime: number,
    volume: number = 0.2
  ) {
    this.init();
    if (!this.ctx || this.isMuted) return;

    try {
      const osc = this.ctx.createOscillator();
      const gainNode = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, startTime);

      // Volume envelope to prevent popping clicks
      gainNode.gain.setValueAtTime(0, startTime);
      gainNode.gain.linearRampToValueAtTime(volume, startTime + 0.02);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      osc.connect(gainNode);
      gainNode.connect(this.ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + duration);
    } catch (e) {
      console.error("Error playing tone", e);
    }
  }

  playSuccess() {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Cheerful double chime (C5 -> E5 -> G5)
    this.playTone(523.25, 'sine', 0.1, now, 0.15); // C5
    this.playTone(659.25, 'sine', 0.1, now + 0.08, 0.15); // E5
    this.playTone(783.99, 'sine', 0.25, now + 0.16, 0.15); // G5
  }

  playFailure() {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Low disappointment buzz slide (G3 -> C3)
    try {
      const osc = this.ctx.createOscillator();
      const gainNode = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(196.00, now); // G3
      osc.frequency.linearRampToValueAtTime(130.81, now + 0.3); // C3

      gainNode.gain.setValueAtTime(0.15, now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

      osc.connect(gainNode);
      gainNode.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.4);
    } catch (e) {
      this.playTone(130.81, 'sawtooth', 0.3, now, 0.15);
    }
  }

  playCombo(comboCount: number) {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Rising scale based on combo! e.g. C4, D4, E4, F4, G4, A4, B4, C5...
    const scale = [261.63, 293.66, 329.63, 349.23, 392.00, 440.00, 493.88, 523.25, 587.33, 659.25, 698.46, 783.99];
    const pitchIndex = Math.min(comboCount - 1, scale.length - 1);
    const freq = scale[pitchIndex] || 261.63;
    
    // Light bright triangle sweep
    this.playTone(freq, 'triangle', 0.15, now, 0.2);
    this.playTone(freq * 2, 'sine', 0.1, now + 0.02, 0.08); // Sweet octave overtone
  }

  playLevelUp() {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Glorious ascending arpeggio and triumph fanfare
    const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50]; // C4, E4, G4, C5, E5, G5, C6
    notes.forEach((freq, index) => {
      this.playTone(freq, 'sine', 0.2, now + index * 0.07, 0.12);
    });
    // Extra thick brass-like square chord at the end
    this.playTone(523.25, 'triangle', 0.4, now + 0.5, 0.1);
    this.playTone(783.99, 'triangle', 0.4, now + 0.5, 0.1);
    this.playTone(1046.50, 'sine', 0.5, now + 0.5, 0.15);
  }

  playGachaRoll() {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Suspenseful accelerate-then-slow beeps
    let delay = 0;
    for (let i = 0; i < 8; i++) {
      const beepFreq = 440 + i * 50;
      this.playTone(beepFreq, 'square', 0.05, now + delay, 0.08);
      delay += 0.08 + (i * 0.02);
    }
  }

  playGachaUnlock() {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Sparkling rainbow chime
    const notes = [880.00, 987.77, 1046.50, 1174.66, 1318.51, 1396.91, 1567.98];
    notes.forEach((freq, index) => {
      this.playTone(freq, 'sine', 0.3, now + index * 0.05, 0.1);
      this.playTone(freq * 1.5, 'sine', 0.2, now + index * 0.05 + 0.02, 0.04);
    });
  }

  playBossWarning() {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Red-alert style pulsing buzzer
    this.playTone(220, 'sawtooth', 0.15, now, 0.15);
    this.playTone(180, 'sawtooth', 0.15, now + 0.2, 0.15);
    this.playTone(220, 'sawtooth', 0.15, now + 0.4, 0.15);
  }
}

export const gameAudio = new SoundSynth();
