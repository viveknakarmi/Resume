/**
 * audio.ts
 *
 * 100% synthesized WebAudio chiptune SFX and music.
 * Zero external audio files or downloads.
 */

// Note frequency definitions (in Hz)
const N = {
  _: 0, // Rest
  // Octave 1 & 2 (Bass)
  E1: 41.2,
  F1: 43.65,
  G1: 49.0,
  Gs1: 51.91,
  A1: 55.0,
  B1: 61.74,
  C2: 65.41,
  D2: 73.42,
  E2: 82.41,
  F2: 87.31,
  G2: 98.0,
  Gs2: 103.83,
  A2: 110.0,
  B2: 123.47,
  C3: 130.81,
  D3: 146.83,
  E3: 164.81,
  F3: 174.61,
  G3: 196.0,
  Gs3: 207.65,
  // Octave 3 & 4 (Arpeggio / Mid)
  A3: 220.0,
  B3: 246.94,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  Gs4: 415.3,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
  Gs5: 830.61,
  // Octave 5 & 6 (High Lead)
  A5: 880.0,
  B5: 987.77,
  C6: 1046.5,
  D6: 1174.66,
  E6: 1318.51,
};

export class RetroChiptuneAudio {
  private ctx: AudioContext | null = null;
  public isMuted = false;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  // Music Scheduler state
  private isMusicPlaying = false;
  private tempo = 128; // BPM
  private currentStep = 0; // 0 to 63 (4 bars of 16th notes)
  private nextStepTime = 0;
  private scheduleAheadTime = 0.18; // Look ahead 180ms
  private schedulerInterval: number | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  public isBossMode = false;

  // === 64-STEP RETRO ARCADE SOUNDTRACK PATTERN ===
  // Bar 1: A minor (Heroic Journey Begins)
  // Bar 2: F major (Emotional Lift & Soaring Peak)
  // Bar 3: G major -> C major (Triumphant Drive)
  // Bar 4: E Harmonic Minor Turnaround (Castlevania/Mega Man Iconic Cadence)
  private readonly leadMelody: { step: number; note: number; dur: number }[] = [
    // Bar 1 (Am)
    { step: 0, note: N.E5, dur: 2 },
    { step: 2, note: N.E5, dur: 1 },
    { step: 3, note: N.D5, dur: 1 },
    { step: 4, note: N.E5, dur: 2 },
    { step: 6, note: N.G5, dur: 2 },
    { step: 8, note: N.A5, dur: 4 },
    { step: 12, note: N.G5, dur: 2 },
    { step: 14, note: N.E5, dur: 2 },

    // Bar 2 (F)
    { step: 16, note: N.F5, dur: 2 },
    { step: 18, note: N.F5, dur: 1 },
    { step: 19, note: N.E5, dur: 1 },
    { step: 20, note: N.F5, dur: 2 },
    { step: 22, note: N.A5, dur: 2 },
    { step: 24, note: N.C6, dur: 4 },
    { step: 28, note: N.A5, dur: 2 },
    { step: 30, note: N.F5, dur: 2 },

    // Bar 3 (G -> C)
    { step: 32, note: N.D5, dur: 2 },
    { step: 34, note: N.D5, dur: 1 },
    { step: 35, note: N.E5, dur: 1 },
    { step: 36, note: N.D5, dur: 2 },
    { step: 38, note: N.C5, dur: 2 },
    { step: 40, note: N.B4, dur: 2 },
    { step: 42, note: N.C5, dur: 2 },
    { step: 44, note: N.D5, dur: 2 },
    { step: 46, note: N.G5, dur: 2 },

    // Bar 4 (E / E7 Harmonic Turnaround)
    { step: 48, note: N.E5, dur: 2 },
    { step: 50, note: N.Gs5, dur: 2 },
    { step: 52, note: N.B5, dur: 2 },
    { step: 54, note: N.A5, dur: 2 },
    { step: 56, note: N.Gs5, dur: 2 },
    { step: 58, note: N.E5, dur: 2 },
    { step: 60, note: N.D5, dur: 2 },
    { step: 62, note: N.B4, dur: 2 },
  ];

  // Fast 16th note arpeggios that give retro games their signature driving energy
  private readonly arpNotes: number[] = [
    // Bar 1 (Am): A3, C4, E4, A4, C4, E4, A4, C5 x 2
    N.A3, N.C4, N.E4, N.A4, N.C4, N.E4, N.A4, N.C5,
    N.A3, N.C4, N.E4, N.A4, N.C4, N.E4, N.A4, N.C5,

    // Bar 2 (F): F3, A3, C4, F4, A3, C4, F4, A4 x 2
    N.F3, N.A3, N.C4, N.F4, N.A3, N.C4, N.F4, N.A4,
    N.F3, N.A3, N.C4, N.F4, N.A3, N.C4, N.F4, N.A4,

    // Bar 3 (G -> C):
    N.G3, N.B3, N.D4, N.G4, N.B3, N.D4, N.G4, N.B4,
    N.C4, N.E4, N.G4, N.C5, N.E4, N.G4, N.C5, N.E5,

    // Bar 4 (E / E7 Harmonic):
    N.E3, N.Gs3, N.B3, N.E4, N.Gs3, N.B3, N.E4, N.Gs4,
    N.B3, N.D4, N.E4, N.Gs4, N.D4, N.E4, N.Gs4, N.B4,
  ];

  // Slap Walking Bassline (Triangle wave)
  private readonly bassNotes: number[] = [
    // Bar 1 (Am)
    N.A1, N._, N.A2, N.A1, N._, N.A2, N.E2, N.A2,
    N.A1, N._, N.A2, N.A1, N._, N.G2, N.A2, N._,

    // Bar 2 (F)
    N.F1, N._, N.F2, N.F1, N._, N.F2, N.C2, N.F2,
    N.F1, N._, N.F2, N.F1, N._, N.E2, N.F2, N._,

    // Bar 3 (G -> C)
    N.G1, N._, N.G2, N.G1, N._, N.G2, N.D2, N.G2,
    N.C2, N._, N.C3, N.C2, N._, N.G2, N.C3, N._,

    // Bar 4 (E / E7)
    N.E1, N._, N.E2, N.E1, N._, N.E2, N.B1, N.E2,
    N.E1, N._, N.Gs1, N._, N.B1, N._, N.E2, N._,
  ];

  constructor() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const saved = window.localStorage.getItem('career_quest_muted');
        if (saved !== null) {
          this.isMuted = saved === 'true';
        }
      }
    } catch {
      // Fallback in environments without localStorage
    }
  }

  public initContext() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.gain.setValueAtTime(this.isMuted ? 0 : 0.08, this.ctx.currentTime);
      this.sfxGain.gain.setValueAtTime(this.isMuted ? 0 : 0.16, this.ctx.currentTime);

      this.musicGain.connect(this.ctx.destination);
      this.sfxGain.connect(this.ctx.destination);

      this.initNoiseBuffer();
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  private initNoiseBuffer() {
    if (!this.ctx) return;
    const bufferSize = this.ctx.sampleRate;
    this.noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
  }

  public toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem('career_quest_muted', String(this.isMuted));
      }
    } catch {
      // Storage fallback
    }

    if (this.ctx && this.musicGain && this.sfxGain) {
      const t = this.ctx.currentTime;
      this.musicGain.gain.setValueAtTime(this.isMuted ? 0 : 0.08, t);
      this.sfxGain.gain.setValueAtTime(this.isMuted ? 0 : 0.16, t);
    }

    if (!this.isMuted && !this.isMusicPlaying) {
      this.startMusic();
    }

    return this.isMuted;
  }

  public resumeAndStartMusic() {
    this.initContext();
    if (!this.isMusicPlaying && !this.isMuted) {
      this.startMusic();
    }
  }

  public startMusic() {
    if (this.isMusicPlaying) return;
    this.initContext();
    if (!this.ctx) return;

    this.isMusicPlaying = true;
    this.currentStep = 0;
    this.nextStepTime = this.ctx.currentTime + 0.05;

    this.schedulerInterval = window.setInterval(() => {
      this.runScheduler();
    }, 45);
  }

  public stopMusic() {
    this.isMusicPlaying = false;
    if (this.schedulerInterval !== null) {
      clearInterval(this.schedulerInterval);
      this.schedulerInterval = null;
    }
  }

  public setBossMode(isBoss: boolean) {
    this.isBossMode = isBoss;
    this.tempo = isBoss ? 138 : 128;
  }

  // === WEB AUDIO LOOK-AHEAD SCHEDULER ===
  private runScheduler() {
    if (!this.ctx || !this.isMusicPlaying || this.isMuted) return;

    const stepDuration = (60 / this.tempo) / 4; // 16th note duration

    while (this.nextStepTime < this.ctx.currentTime + this.scheduleAheadTime) {
      this.scheduleStep(this.currentStep, this.nextStepTime, stepDuration);
      this.nextStepTime += stepDuration;
      this.currentStep = (this.currentStep + 1) % 64;
    }
  }

  private scheduleStep(step: number, time: number, stepDur: number) {
    if (!this.ctx || !this.musicGain || this.isMuted) return;

    // 1. Channel 1: Lead Melody
    const leadEntry = this.leadMelody.find((m) => m.step === step);
    if (leadEntry && leadEntry.note > 0) {
      this.scheduleLeadNote(leadEntry.note, time, leadEntry.dur * stepDur);
    }

    // 2. Channel 2: Arpeggio Riff
    const arpFreq = this.arpNotes[step % this.arpNotes.length];
    if (arpFreq > 0) {
      this.scheduleArpNote(arpFreq, time, stepDur * 0.85);
    }

    // 3. Channel 3: Bassline
    const bassFreq = this.bassNotes[step % this.bassNotes.length];
    if (bassFreq > 0) {
      this.scheduleBassNote(bassFreq, time, stepDur * 1.4);
    }

    // 4. Channel 4: Chiptune Drums (Kick, Snare, Hi-Hat)
    const isKick = step % 8 === 0 || (this.isBossMode && step % 4 === 0);
    const isSnare = step % 8 === 4 || (step >= 56 && step % 2 === 0); // Snare roll at end of bar 4
    const isHiHat = step % 2 === 0 && !isSnare;

    if (isKick) {
      this.scheduleKick(time);
    }
    if (isSnare) {
      this.scheduleSnare(time, step >= 56);
    }
    if (isHiHat) {
      this.scheduleHiHat(time);
    }
  }

  // === CHIPTUNE VOICE SYNTHESIZERS ===

  private scheduleLeadNote(freq: number, time: number, duration: number) {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, time);

    // Subtle 6Hz vibrato for singing arcade hero lead
    if (duration > 0.16) {
      const vibrato = this.ctx.createOscillator();
      const vibGain = this.ctx.createGain();
      vibrato.frequency.value = 6;
      vibGain.gain.value = freq * 0.015;
      vibrato.connect(osc.frequency);
      vibrato.start(time + 0.08);
      vibrato.stop(time + duration);
    }

    // Punchy arcade envelope
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.085, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.06, time + 0.06);
    gain.gain.setValueAtTime(0.06, time + duration - 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

    osc.connect(gain);
    gain.connect(this.musicGain);

    osc.start(time);
    osc.stop(time + duration);
  }

  private scheduleArpNote(freq: number, time: number, duration: number) {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, time);

    gain.gain.setValueAtTime(0.035, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

    osc.connect(gain);
    gain.connect(this.musicGain);

    osc.start(time);
    osc.stop(time + duration);
  }

  private scheduleBassNote(freq: number, time: number, duration: number) {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    gain.gain.setValueAtTime(0.13, time);
    gain.gain.exponentialRampToValueAtTime(0.08, time + 0.07);
    gain.gain.setValueAtTime(0.08, time + duration - 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

    osc.connect(gain);
    gain.connect(this.musicGain);

    osc.start(time);
    osc.stop(time + duration);
  }

  private scheduleKick(time: number) {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(145, time);
    osc.frequency.exponentialRampToValueAtTime(36, time + 0.11);

    gain.gain.setValueAtTime(0.18, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.11);

    osc.connect(gain);
    gain.connect(this.musicGain);

    osc.start(time);
    osc.stop(time + 0.12);
  }

  private scheduleSnare(time: number, isRoll = false) {
    if (!this.ctx || !this.noiseBuffer || !this.musicGain) return;

    // White noise burst
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(1100, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(isRoll ? 0.07 : 0.09, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.13);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    noise.start(time);
    noise.stop(time + 0.14);

    // Mid-range tone snap
    const tone = this.ctx.createOscillator();
    const toneGain = this.ctx.createGain();
    tone.type = 'triangle';
    tone.frequency.setValueAtTime(190, time);
    tone.frequency.exponentialRampToValueAtTime(75, time + 0.07);

    toneGain.gain.setValueAtTime(0.08, time);
    toneGain.gain.exponentialRampToValueAtTime(0.001, time + 0.07);

    tone.connect(toneGain);
    toneGain.connect(this.musicGain);

    tone.start(time);
    tone.stop(time + 0.08);
  }

  private scheduleHiHat(time: number) {
    if (!this.ctx || !this.noiseBuffer || !this.musicGain) return;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(8000, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.032, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.04);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    noise.start(time);
    noise.stop(time + 0.045);
  }

  // === COMPLETE RETRO SOUND EFFECTS SUITE ===

  public playTone(freq: number, type: OscillatorType = 'sine', duration = 0.12, volume = 0.08) {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx || !this.sfxGain) return;

    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      gain.gain.setValueAtTime(volume, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch {
      // Audio fallback
    }
  }

  public playPunch() {
    this.playTone(180, 'square', 0.08, 0.13);
    setTimeout(() => this.playTone(110, 'triangle', 0.1, 0.11), 30);
  }

  public playKick() {
    this.playTone(340, 'sine', 0.14, 0.13);
    setTimeout(() => this.playTone(160, 'sawtooth', 0.12, 0.11), 40);
  }

  public playUppercut() {
    this.playTone(220, 'square', 0.1, 0.14);
    setTimeout(() => this.playTone(440, 'sawtooth', 0.18, 0.16), 50);
    setTimeout(() => this.playTone(880, 'sine', 0.22, 0.12), 110);
  }

  public playDiveKick() {
    this.playTone(520, 'sawtooth', 0.12, 0.16);
    setTimeout(() => this.playTone(120, 'square', 0.25, 0.22), 60);
  }

  public playHit() {
    this.playTone(95, 'sawtooth', 0.16, 0.2);
    setTimeout(() => this.playTone(70, 'square', 0.12, 0.16), 40);
  }

  public playKO() {
    this.playTone(392, 'square', 0.1, 0.15);
    setTimeout(() => this.playTone(523.25, 'triangle', 0.15, 0.18), 70);
    setTimeout(() => this.playTone(659.25, 'sawtooth', 0.25, 0.2), 140);
  }

  public playSmash() {
    this.playTone(220, 'square', 0.15, 0.18);
    this.playTone(90, 'sawtooth', 0.25, 0.2);
  }

  public playHeal() {
    this.playTone(523.25, 'sine', 0.1, 0.14);
    setTimeout(() => this.playTone(659.25, 'triangle', 0.12, 0.16), 50);
    setTimeout(() => this.playTone(783.99, 'sine', 0.18, 0.18), 100);
  }

  public playDataPickup() {
    this.playTone(660, 'sine', 0.12, 0.15);
    setTimeout(() => this.playTone(880, 'square', 0.14, 0.13), 60);
    setTimeout(() => this.playTone(1100, 'sine', 0.16, 0.14), 120);
  }

  public playSpecial(type: string) {
    if (type === 'hyperbeam') {
      this.playTone(180, 'sawtooth', 0.3, 0.25);
      this.playTone(360, 'square', 0.4, 0.22);
      setTimeout(() => this.playTone(880, 'sine', 0.5, 0.2), 100);
    } else {
      this.playTone(280, 'triangle', 0.2, 0.2);
      this.playTone(560, 'sawtooth', 0.3, 0.2);
    }
  }

  public playVictory() {
    const notes = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      setTimeout(() => this.playTone(freq, 'triangle', 0.22, 0.22), idx * 110);
    });
  }

  public playJump() {
    this.playTone(360, 'square', 0.1, 0.12);
  }

  public playStamp() {
    // Deep solid stamp impact: sharp low transient followed by paper cushion
    this.playTone(130, 'triangle', 0.08, 0.22);
    setTimeout(() => this.playTone(65, 'square', 0.12, 0.18), 25);
  }

  public playPaperRustle() {
    // Crisp paper slide/turn sound
    this.playTone(640, 'triangle', 0.04, 0.08);
    setTimeout(() => this.playTone(820, 'sine', 0.05, 0.07), 35);
  }

  public playTerminalChime() {
    // Navision 2013 GL batch success chime (high harmonic arpeggio)
    const chords = [523.25, 659.25, 783.99, 1046.5]; // C major chord
    chords.forEach((freq, idx) => {
      setTimeout(() => this.playTone(freq, 'sine', 0.16, 0.16), idx * 60);
    });
  }

  public playEmailSend() {
    // Outlook 2013 swoosh sound (rising sweep + airy chime)
    this.playTone(440, 'triangle', 0.08, 0.12);
    setTimeout(() => this.playTone(660, 'sine', 0.1, 0.15), 40);
    setTimeout(() => this.playTone(880, 'sine', 0.18, 0.18), 80);
  }

  public playFilingSound() {
    // Windows file move / folder drop click
    this.playTone(320, 'square', 0.05, 0.14);
    setTimeout(() => this.playTone(480, 'triangle', 0.08, 0.12), 40);
  }

  public playMouseClick() {
    // Crisp mechanical mouse button click
    this.playTone(800, 'square', 0.02, 0.1);
  }

  public playTalkChime() {
    // GTA-style dialogue pop/talk blip
    this.playTone(587.33, 'triangle', 0.08, 0.14); // D5
    setTimeout(() => this.playTone(880.0, 'sine', 0.12, 0.15), 50); // A5
  }

  public playCookingSizzle() {
    // Kitchen grill sizzle sound
    this.playTone(180, 'sawtooth', 0.15, 0.16);
    setTimeout(() => this.playTone(260, 'square', 0.18, 0.14), 40);
    setTimeout(() => this.playTone(520, 'sine', 0.2, 0.1), 90);
  }

  public playCoffeeBrew() {
    // Espresso machine bubbling / pouring sound
    this.playTone(420, 'sine', 0.1, 0.12);
    setTimeout(() => this.playTone(540, 'triangle', 0.12, 0.14), 60);
    setTimeout(() => this.playTone(660, 'sine', 0.15, 0.12), 120);
  }

  public playJumpSound() {
    this.playJump();
  }

  public playPunchSound() {
    this.playPunch();
  }

  public playKickSound() {
    this.playKick();
  }
}

// Backward compatibility alias
export const AudioManager = RetroChiptuneAudio;
export const RetroAudioSystem = RetroChiptuneAudio;
export type RetroAudioSystem = RetroChiptuneAudio;

