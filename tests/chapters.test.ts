import { describe, it, expect } from 'vitest';
import {
  CANDIDATE,
  CAREER_ROLES,
  SIGNATURE_PROJECTS,
  SKILL_CATEGORIES,
  EDUCATION_ITEMS,
  WORLD_LANDMARKS,
} from '../src/story/chapters';

describe('Modern Career Journey Data', () => {
  it('contains candidate profile with verified stats', () => {
    expect(CANDIDATE.name).toBe('Vivek Anand Nakarmi');
    expect(CANDIDATE.title).toContain('Automated Solutions');
    expect(CANDIDATE.location).toContain('Sydney');
    expect(CANDIDATE.stats.length).toBeGreaterThanOrEqual(4);
  });

  it('contains all 8 career roles in chronological order', () => {
    expect(CAREER_ROLES.length).toBe(8);

    // Verify Chapter 1 is Cerno 2013
    expect(CAREER_ROLES[0].id).toBe('ch1-cerno');
    expect(CAREER_ROLES[0].yearNumber).toBe(2013);

    // Verify Chapter 8 is Present Day Agentic Solutions
    expect(CAREER_ROLES[7].id).toBe('ch8-now');
    expect(CAREER_ROLES[7].role).toContain('Automated Solutions');
    expect(CAREER_ROLES[7].techStack).toContain('Agentic AI Workflows');

    // Chronological order verification
    for (let i = 0; i < CAREER_ROLES.length - 1; i++) {
      expect(CAREER_ROLES[i + 1].yearNumber).toBeGreaterThanOrEqual(CAREER_ROLES[i].yearNumber);
    }
  });

  it('ensures each career role has key metrics, responsibilities and tech stack', () => {
    for (const role of CAREER_ROLES) {
      expect(role.keyMetric.length).toBeGreaterThan(0);
      expect(role.responsibilities.length).toBeGreaterThan(0);
      expect(role.techStack.length).toBeGreaterThan(0);
      expect(role.summary.length).toBeGreaterThan(0);
    }
  });

  it('contains signature technical projects with metrics, problems and solutions', () => {
    expect(SIGNATURE_PROJECTS.length).toBe(6);
    for (const proj of SIGNATURE_PROJECTS) {
      expect(proj.title.length).toBeGreaterThan(0);
      expect(proj.metric.length).toBeGreaterThan(0);
      expect(proj.problem.length).toBeGreaterThan(0);
      expect(proj.solution.length).toBeGreaterThan(0);
      expect(proj.technologies.length).toBeGreaterThan(0);
      expect(proj.keyOutcomes.length).toBeGreaterThan(0);
    }
  });

  it('contains categorized technical competencies and education', () => {
    expect(SKILL_CATEGORIES.length).toBe(4);
    expect(EDUCATION_ITEMS.length).toBe(4);
  });

  it('contains 12 interactive world landmarks with valid spatial coordinates', () => {
    expect(WORLD_LANDMARKS.length).toBe(12);
    for (const lm of WORLD_LANDMARKS) {
      expect(lm.x).toBeGreaterThan(0);
      expect(lm.w).toBeGreaterThan(0);
      expect(lm.h).toBeGreaterThan(0);
      expect(lm.title.length).toBeGreaterThan(0);
    }
  });
});
