import { describe, it, expect } from 'vitest';
import {
  CAREER_ROLES,
  SKILL_CATEGORIES,
  EDUCATION_ITEMS,
  HOBBIES_LIST,
  WORLD_LANDMARKS,
} from '../src/story/chapters';

describe('Dedicated Components Architecture', () => {
  describe('Workplace History Component', () => {
    it('has exactly 8 distinct linear career workplaces', () => {
      expect(CAREER_ROLES.length).toBe(8);
      const uniqueIds = new Set(CAREER_ROLES.map((r) => r.id));
      expect(uniqueIds.size).toBe(8);
    });

    it('demarcates each workplace with distinct company, metric and role', () => {
      for (const role of CAREER_ROLES) {
        expect(role.role).toBeTruthy();
        expect(role.company).toBeTruthy();
        expect(role.keyMetric).toBeTruthy();
        expect(role.periodText).toBeTruthy();
      }
    });
  });

  describe('Skills Matrix Component', () => {
    it('provides categorized technical competencies across all 4 key domains', () => {
      expect(SKILL_CATEGORIES.length).toBe(4);
      const names = SKILL_CATEGORIES.map((c) => c.name);
      expect(names).toContain('Automation & AI');
      expect(names).toContain('Data Engineering & BI');
      expect(names).toContain('Financial & Payroll Systems');
      expect(names).toContain('Leadership & Governance');
    });

    it('contains comprehensive enterprise skill items', () => {
      const totalSkills = SKILL_CATEGORIES.reduce((acc, cat) => acc + cat.skills.length, 0);
      expect(totalSkills).toBeGreaterThanOrEqual(20);

      // Verify specific critical skills
      const allSkills = SKILL_CATEGORIES.flatMap((c) => c.skills);
      expect(allSkills).toContain('Agentic AI Workflows');
      expect(allSkills).toContain('Micro-App Development');
      expect(allSkills).toContain('Google BigQuery');
      expect(allSkills).toContain('Looker Studio BI');
      expect(allSkills).toContain('Fair Work Award Compliance');
      expect(allSkills).toContain('Month-End Financial Closes');
    });
  });

  describe('Education & Certifications Component', () => {
    it('features 4 accredited credentials with institutions and years', () => {
      expect(EDUCATION_ITEMS.length).toBe(4);
      for (const edu of EDUCATION_ITEMS) {
        expect(edu.title).toBeTruthy();
        expect(edu.institution).toBeTruthy();
        expect(edu.year).toBeTruthy();
        expect(edu.details).toBeTruthy();
      }
    });

    it('includes Sydney TAFE and UNSW qualifications', () => {
      const institutions = EDUCATION_ITEMS.map((e) => e.institution);
      expect(institutions.some((i) => i.includes('TAFE'))).toBe(true);
      expect(institutions.some((i) => i.includes('UNSW') || i.includes('New South Wales'))).toBe(true);
    });
  });

  describe('Hobbies & Recreation Component', () => {
    it('features personal interests with icons and descriptions', () => {
      expect(HOBBIES_LIST.length).toBe(4);
      for (const hobby of HOBBIES_LIST) {
        expect(hobby.title).toBeTruthy();
        expect(hobby.icon).toBeTruthy();
        expect(hobby.description).toBeTruthy();
      }
    });

    it('includes personal coding, national park bushwalking, photography, and chess', () => {
      const titles = HOBBIES_LIST.map((h) => h.title);
      expect(titles.some((t) => t.includes('Coding') || t.includes('Agentic'))).toBe(true);
      expect(titles.some((t) => t.includes('Bushwalking') || t.includes('Parks'))).toBe(true);
      expect(titles.some((t) => t.includes('Photography'))).toBe(true);
      expect(titles.some((t) => t.includes('Chess') || t.includes('Board Games'))).toBe(true);
    });
  });

  describe('World Landmark Component Types', () => {
    it('defines distinct landmarks for skills, education, hobbies, projects, and career', () => {
      const types = new Set(WORLD_LANDMARKS.map((l) => l.type));
      expect(types.has('career')).toBe(true);
      expect(types.has('skills')).toBe(true);
      expect(types.has('education')).toBe(true);
      expect(types.has('hobbies')).toBe(true);
      expect(types.has('project')).toBe(true);
    });

    it('ensures each landmark has non-overlapping, accessible x coordinates', () => {
      for (let i = 0; i < WORLD_LANDMARKS.length - 1; i++) {
        expect(WORLD_LANDMARKS[i + 1].x).toBeGreaterThan(WORLD_LANDMARKS[i].x);
      }
    });
  });
});
