import { describe, it, expect } from 'vitest';
import { CAREER_ROLES } from '../src/story/chapters';

describe('Milestone Progression & Highlights', () => {
  it('covers all eras from Cerno 2013 to Present', () => {
    const years = CAREER_ROLES.map((m) => m.year);
    expect(years).toContain('2013');
    expect(years).toContain('2015');
    expect(years).toContain('2015–18');
    expect(years).toContain('2018–21');
    expect(years).toContain('2021');
    expect(years).toContain('2021–23');
    expect(years).toContain('2023–24');
    expect(years).toContain('Present');
  });

  it('validates authentic current role details in milestone 8', () => {
    const current = CAREER_ROLES[7];
    expect(current.role).toBe('Automated Solutions & Micro-Apps Specialist');
    expect(current.summary).toContain('agentic');
    expect(current.summary).toContain('month-end');
    expect(current.summary).toContain('3rd-party');
  });

  it('ensures distinct neon accent color assigned to each milestone', () => {
    const colors = CAREER_ROLES.map((m) => m.color);
    const uniqueColors = new Set(colors);
    expect(uniqueColors.size).toBe(CAREER_ROLES.length);
  });
});
