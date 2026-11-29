/**
 * state.ts
 *
 * Game progression, active chapter, unlocked abilities,
 * collected skills inventory, and local storage save system.
 */

import { RESUME_DATA, ResumeRole } from '../story/chapters';

export type GameMode = 'TITLE' | 'PLAYING' | 'CHALLENGE' | 'CARD_OPEN' | 'DIALOGUE' | 'PAUSED' | 'ENDING';

export interface GameStateData {
  currentChapterIndex: number;
  unlockedChapterMax: number;
  collectedSkills: string[];
  challengeCompleted: Record<string, boolean>;
  highScores: Record<string, number>;
}

export class GameStateManager {
  public mode: GameMode = 'PLAYING';
  public currentChapterIndex = 0;
  public unlockedChapterMax = 0;
  public collectedSkills: Set<string> = new Set();
  public challengeCompleted: Record<string, boolean> = {};
  public highScores: Record<string, number> = {};

  constructor() {
    this.load();
  }

  get currentChapter(): ResumeRole {
    return RESUME_DATA.chapters[this.currentChapterIndex] || RESUME_DATA.chapters[0];
  }

  save() {
    const data: GameStateData = {
      currentChapterIndex: this.currentChapterIndex,
      unlockedChapterMax: this.unlockedChapterMax,
      collectedSkills: Array.from(this.collectedSkills),
      challengeCompleted: this.challengeCompleted,
      highScores: this.highScores,
    };
    try {
      localStorage.setItem('career_quest_save_v1', JSON.stringify(data));
    } catch {
      // Ignore if localStorage unavailable
    }
  }

  load() {
    try {
      const raw = localStorage.getItem('career_quest_save_v1');
      if (raw) {
        const data: GameStateData = JSON.parse(raw);
        this.currentChapterIndex = Math.min(data.currentChapterIndex || 0, RESUME_DATA.chapters.length - 1);
        this.unlockedChapterMax = Math.max(0, data.unlockedChapterMax || 0);
        this.collectedSkills = new Set(data.collectedSkills || []);
        this.challengeCompleted = data.challengeCompleted || {};
        this.highScores = data.highScores || {};
      }
    } catch {
      // Default initial state
    }
  }

  resetProgress() {
    this.currentChapterIndex = 0;
    this.unlockedChapterMax = 0;
    this.collectedSkills.clear();
    this.challengeCompleted = {};
    this.highScores = {};
    this.mode = 'PLAYING';
    localStorage.removeItem('career_quest_save_v1');
  }

  collectSkill(skillName: string): boolean {
    if (!this.collectedSkills.has(skillName)) {
      this.collectedSkills.add(skillName);
      this.save();
      return true;
    }
    return false;
  }

  completeCurrentChallenge() {
    const chId = this.currentChapter.id;
    this.challengeCompleted[chId] = true;
    if (this.currentChapterIndex >= this.unlockedChapterMax) {
      this.unlockedChapterMax = Math.min(this.currentChapterIndex + 1, RESUME_DATA.chapters.length - 1);
    }
    this.save();
  }

  warpToChapter(index: number) {
    if (index >= 0 && index < RESUME_DATA.chapters.length) {
      this.currentChapterIndex = index;
      if (index > this.unlockedChapterMax) {
        this.unlockedChapterMax = index;
      }
      this.save();
    }
  }
}
