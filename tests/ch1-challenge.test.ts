import { describe, it, expect } from 'vitest';
import { SIGNATURE_PROJECTS, WORLD_LANDMARKS } from '../src/story/chapters';

describe('Signature Projects & Landmark Integration', () => {
  it('has detailed signature projects covering AI, BI and Automation', () => {
    expect(SIGNATURE_PROJECTS.length).toBe(6);
    const categories = SIGNATURE_PROJECTS.map((p) => p.category);
    expect(categories).toContain('AI & Automation');
    expect(categories).toContain('Data Engineering & BI');
    expect(categories).toContain('Financial & Payroll Systems');
  });

  it('validates Agentic AI Micro-Apps project details', () => {
    const aiProj = SIGNATURE_PROJECTS.find((p) => p.id === 'proj-agentic-apps');
    expect(aiProj).toBeDefined();
    expect(aiProj?.technologies).toContain('Agentic AI Workflows');
    expect(aiProj?.technologies).toContain('Automated Micro-Apps');
  });

  it('validates BigQuery & 100+ Looker Dashboards project details', () => {
    const biProj = SIGNATURE_PROJECTS.find((p) => p.id === 'proj-bigquery-looker');
    expect(biProj).toBeDefined();
    expect(biProj?.metric).toContain('100+');
    expect(biProj?.technologies).toContain('Google BigQuery');
    expect(biProj?.technologies).toContain('Looker Studio');
  });

  it('ensures every landmark connects to a valid reference or section', () => {
    for (const lm of WORLD_LANDMARKS) {
      expect(lm.referenceId).toBeDefined();
      expect(lm.iconSymbol).toBeDefined();
      expect(lm.tooltip).toBeDefined();
    }
  });
});
