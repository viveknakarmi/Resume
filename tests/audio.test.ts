import { describe, it, expect } from 'vitest';
import { RetroChiptuneAudio, AudioManager } from '../src/engine/audio';

describe('Retro Chiptune Soundtrack & Audio Engine', () => {
  it('instantiates cleanly with default settings', () => {
    const audio = new RetroChiptuneAudio();
    expect(audio.isMuted).toBe(false);
    expect(audio.isBossMode).toBe(false);
  });

  it('correctly toggles mute state', () => {
    const audio = new RetroChiptuneAudio();
    const muted = audio.toggleMute();
    expect(muted).toBe(true);
    expect(audio.isMuted).toBe(true);

    const unmuted = audio.toggleMute();
    expect(unmuted).toBe(false);
    expect(audio.isMuted).toBe(false);
  });

  it('shifts boss battle mode and adjusts intensity', () => {
    const audio = new RetroChiptuneAudio();
    expect(audio.isBossMode).toBe(false);

    audio.setBossMode(true);
    expect(audio.isBossMode).toBe(true);

    audio.setBossMode(false);
    expect(audio.isBossMode).toBe(false);
  });

  it('provides the backward compatibility AudioManager alias', () => {
    expect(AudioManager).toBe(RetroChiptuneAudio);
    const mgr = new AudioManager();
    expect(mgr).toBeInstanceOf(RetroChiptuneAudio);
  });
});
