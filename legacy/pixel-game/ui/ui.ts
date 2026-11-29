/**
 * ui.ts
 *
 * DOM UI controller for detail cards, recruiter plain resume modal,
 * chapter select warp, and sound toggle.
 */

import { RESUME_DATA, ResumeRole } from '../story/chapters';
import { GameStateManager } from '../engine/state';
import { AudioManager } from '../engine/audio';

export class UIManager {
  private detailModal: HTMLElement | null;
  private plainResumeModal: HTMLElement | null;
  private chapterSelectModal: HTMLElement | null;

  constructor(
    private state: GameStateManager,
    private audio: AudioManager,
    private onWarp: (chapterIndex: number) => void
  ) {
    this.detailModal = document.getElementById('detail-card-modal');
    this.plainResumeModal = document.getElementById('plain-resume-modal');
    this.chapterSelectModal = document.getElementById('chapter-select-modal');

    this.bindEvents();
    this.populatePlainResume();
  }

  private bindEvents() {
    // Sound toggle button
    const soundBtn = document.getElementById('sound-btn');
    if (soundBtn) {
      soundBtn.textContent = this.audio.isMuted ? '🔇 Sound: OFF' : '🔊 Sound: ON';
      soundBtn.addEventListener('click', () => {
        const isMuted = this.audio.toggleMute();
        soundBtn.textContent = isMuted ? '🔇 Sound: OFF' : '🔊 Sound: ON';
      });
    }

    // Reset progress button
    const resetBtn = document.getElementById('reset-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (confirm('Restart quest from 2013?')) {
          this.state.resetProgress();
          window.location.reload();
        }
      });
    }

    // Plain Resume button
    const plainResumeBtn = document.getElementById('plain-resume-btn');
    if (plainResumeBtn) {
      plainResumeBtn.addEventListener('click', () => {
        this.openPlainResume();
      });
    }

    const closePlainResume = document.getElementById('close-plain-resume');
    if (closePlainResume) {
      closePlainResume.addEventListener('click', () => {
        this.closePlainResume();
      });
    }

    const printBtn = document.getElementById('resume-print-btn');
    if (printBtn) {
      printBtn.addEventListener('click', () => {
        window.print();
      });
    }

    // Chapter Select button
    const chapterSelectBtn = document.getElementById('chapter-select-btn');
    if (chapterSelectBtn) {
      chapterSelectBtn.addEventListener('click', () => {
        this.openChapterSelect();
      });
    }

    const closeChapterSelect = document.getElementById('close-chapter-select');
    if (closeChapterSelect) {
      closeChapterSelect.addEventListener('click', () => {
        this.closeChapterSelect();
      });
    }

    // Detail card close and continue
    const closeDetailModal = document.getElementById('close-detail-modal');
    if (closeDetailModal) {
      closeDetailModal.addEventListener('click', () => {
        this.closeDetailCard();
      });
    }

    const cardContinueBtn = document.getElementById('card-continue-btn');
    if (cardContinueBtn) {
      cardContinueBtn.addEventListener('click', () => {
        this.closeDetailCard();
        // Advance to next chapter if available
        const nextIdx = this.state.currentChapterIndex + 1;
        if (nextIdx < RESUME_DATA.chapters.length) {
          this.onWarp(nextIdx);
        }
      });
    }
  }

  showDetailCard(chapter: ResumeRole) {
    if (!this.detailModal) return;

    this.state.mode = 'CARD_OPEN';

    const titleEl = document.getElementById('card-role-title');
    const compDatesEl = document.getElementById('card-company-dates');
    const contentEl = document.getElementById('card-content-body');
    const skillsEl = document.getElementById('card-skills-row');

    if (titleEl) titleEl.textContent = `${chapter.role} — ${chapter.company}`;
    if (compDatesEl) compDatesEl.textContent = `${chapter.location} • ${chapter.dates}`;

    if (contentEl) {
      contentEl.innerHTML = `
        <p style="margin-bottom: 12px; font-weight: 500; color: #f8fafc;">${chapter.summary}</p>
        <p style="font-weight: 600; color: #38bdf8; margin-bottom: 6px;">Key Responsibilities & Achievements:</p>
        <ul>
          ${chapter.bulletPoints.map((bp) => `<li>${bp}</li>`).join('')}
        </ul>
        <div style="margin-top: 14px; background: rgba(30, 45, 70, 0.4); padding: 10px 14px; border-radius: 6px; border-left: 3px solid #00ddeb;">
          <strong style="color: #38f8d4;">Unlocked Ability: ${chapter.abilityUnlocked.name}</strong>
          <p style="font-size: 0.85rem; color: #94a3b8; margin-top: 2px;">${chapter.abilityUnlocked.description}</p>
        </div>
      `;
    }

    if (skillsEl) {
      skillsEl.innerHTML = chapter.skillsLearned
        .map((s) => `<span class="badge highlight">★ ${s}</span>`)
        .join('');
    }

    this.detailModal.classList.add('open');
  }

  closeDetailCard() {
    if (this.detailModal) {
      this.detailModal.classList.remove('open');
    }
    this.state.mode = 'PLAYING';
  }

  openPlainResume() {
    if (!this.plainResumeModal) return;
    this.plainResumeModal.classList.add('open');
    this.state.mode = 'PAUSED';
  }

  closePlainResume() {
    if (!this.plainResumeModal) return;
    this.plainResumeModal.classList.remove('open');
    this.state.mode = 'PLAYING';
  }

  openChapterSelect() {
    if (!this.chapterSelectModal) return;
    const container = document.getElementById('chapter-list-container');
    if (container) {
      container.innerHTML = RESUME_DATA.chapters
        .map((ch, idx) => {
          const isUnlocked = idx <= this.state.unlockedChapterMax;
          const isCurrent = idx === this.state.currentChapterIndex;
          return `
            <button class="retro-btn ${isCurrent ? 'primary' : ''}" style="width: 100%; text-align: left; justify-content: space-between;" ${!isUnlocked ? 'disabled style="opacity: 0.45; cursor: not-allowed;"' : ''} data-warp="${idx}">
              <span>CH ${ch.chapterNumber}: ${ch.role} (${ch.startYear})</span>
              <span>${isUnlocked ? (isCurrent ? '● CURRENT' : '➔ WARP') : '🔒 LOCKED'}</span>
            </button>
          `;
        })
        .join('');

      container.querySelectorAll('button[data-warp]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          const target = (e.currentTarget as HTMLElement).getAttribute('data-warp');
          if (target !== null) {
            this.closeChapterSelect();
            this.onWarp(parseInt(target, 10));
          }
        });
      });
    }

    this.chapterSelectModal.classList.add('open');
    this.state.mode = 'PAUSED';
  }

  closeChapterSelect() {
    if (!this.chapterSelectModal) return;
    this.chapterSelectModal.classList.remove('open');
    this.state.mode = 'PLAYING';
  }

  private populatePlainResume() {
    const body = document.getElementById('plain-resume-body');
    if (!body) return;

    const { candidate, chapters, skills, education, achievements } = RESUME_DATA;

    body.innerHTML = `
      <div class="resume-header">
        <h1>${candidate.name}</h1>
        <p><strong>${candidate.tagline}</strong></p>
        <p>${candidate.location} • <a href="${candidate.linkedIn}" style="color: #38bdf8;" target="_blank">LinkedIn</a> • <a href="${candidate.github}" style="color: #38bdf8;" target="_blank">GitHub</a></p>
      </div>

      <div class="resume-section">
        <h2>Professional Summary</h2>
        <p style="line-height: 1.6; color: #cbd5e1;">${candidate.summary}</p>
      </div>

      <div class="resume-section">
        <h2>Career History</h2>
        ${chapters
          .slice()
          .reverse()
          .map(
            (ch) => `
          <div class="resume-role">
            <div class="resume-role-header">
              <span>${ch.role}</span>
              <span style="color: #94a3b8; font-weight: normal;">${ch.dates}</span>
            </div>
            <div class="resume-role-company">${ch.company} — ${ch.location}</div>
            <ul style="margin: 6px 0 10px 18px; color: #cbd5e1; font-size: 0.92rem; line-height: 1.5;">
              ${ch.bulletPoints.map((bp) => `<li>${bp}</li>`).join('')}
            </ul>
          </div>
        `
          )
          .join('')}
      </div>

      <div class="resume-section">
        <h2>Skills & Competencies</h2>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px;">
          ${skills
            .map(
              (cat) => `
            <div style="background: rgba(30, 45, 70, 0.4); padding: 10px; border-radius: 6px;">
              <strong style="color: #38bdf8; font-size: 0.88rem;">${cat.category}</strong>
              <div style="display: flex; flex-wrap: wrap; gap: 4px; margin-top: 6px;">
                ${cat.items.map((it) => `<span class="badge">${it.name}</span>`).join('')}
              </div>
            </div>
          `
            )
            .join('')}
        </div>
      </div>

      <div class="resume-section">
        <h2>Education & Certifications</h2>
        <ul style="margin: 6px 0 10px 18px; color: #cbd5e1; font-size: 0.92rem; line-height: 1.5;">
          ${education
            .map(
              (ed) => `
            <li>
              <strong>${ed.title}</strong> — ${ed.institution} (${ed.year})
              ${ed.details ? `<div style="color: #94a3b8; font-size: 0.85rem;">${ed.details}</div>` : ''}
            </li>
          `
            )
            .join('')}
        </ul>
      </div>

      <div class="resume-section">
        <h2>Key Achievements</h2>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px;">
          ${achievements
            .map(
              (ach) => `
            <div style="border: 1px solid #334155; padding: 10px; border-radius: 6px; background: #1e293b;">
              <div style="color: #38f8d4; font-weight: bold; font-size: 0.95rem;">${ach.metric}</div>
              <div style="font-weight: 600; color: #f8fafc; font-size: 0.85rem; margin-top: 2px;">${ach.title}</div>
              <div style="color: #94a3b8; font-size: 0.8rem; margin-top: 4px;">${ach.description}</div>
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    `;
  }
}
