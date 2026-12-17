// Web Audio API orqali shaxmat ovoz effektlari (tashqi audio faylsiz)

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  _getContext() {
    if (!this.enabled) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setEnabled(val) {
    this.enabled = Boolean(val);
  }

  _playTone({ freq = 440, endFreq = null, duration = 0.09, type = 'sine', gain = 0.18, delay = 0 }) {
    const ctx = this._getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    amp.gain.setValueAtTime(0.001, now);
    amp.gain.exponentialRampToValueAtTime(gain, now + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(amp);
    amp.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playMove() {
    this._playTone({ freq: 260, endFreq: 160, duration: 0.065, type: 'triangle', gain: 0.2 });
  }

  playCapture() {
    this._playTone({ freq: 380, endFreq: 120, duration: 0.09, type: 'sawtooth', gain: 0.16 });
    this._playTone({ freq: 190, endFreq: 90, duration: 0.08, type: 'triangle', gain: 0.18, delay: 0.02 });
  }

  playCastle() {
    this._playTone({ freq: 240, endFreq: 180, duration: 0.06, type: 'triangle', gain: 0.18 });
    this._playTone({ freq: 300, endFreq: 210, duration: 0.07, type: 'triangle', gain: 0.18, delay: 0.08 });
  }

  playCheck() {
    this._playTone({ freq: 560, endFreq: 420, duration: 0.14, type: 'square', gain: 0.12 });
    this._playTone({ freq: 720, endFreq: 520, duration: 0.12, type: 'sine', gain: 0.14, delay: 0.05 });
  }

  playCheckmate() {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, idx) => {
      this._playTone({ freq: n, duration: 0.22, type: 'triangle', gain: 0.16, delay: idx * 0.09 });
    });
  }

  playGameEnd() {
    this._playTone({ freq: 392, endFreq: 261.6, duration: 0.25, type: 'triangle', gain: 0.16 });
  }

  playSuccess() {
    this._playTone({ freq: 523.25, duration: 0.1, type: 'sine', gain: 0.15 });
    this._playTone({ freq: 659.25, duration: 0.14, type: 'sine', gain: 0.15, delay: 0.08 });
    this._playTone({ freq: 783.99, duration: 0.2, type: 'sine', gain: 0.16, delay: 0.16 });
  }

  playError() {
    this._playTone({ freq: 220, endFreq: 140, duration: 0.15, type: 'sawtooth', gain: 0.12 });
  }
}

export const soundEngine = new SoundEngine();
