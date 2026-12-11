import { describe, it, expect } from 'vitest';
import { getCampaignReadiness, textLength } from './campaignReadiness';

describe('campaignReadiness', () => {
  describe('textLength', () => {
    it('should strip HTML tags', () => {
      expect(textLength('<p>hello</p>')).toBe(5);
    });

    it('should collapse whitespace', () => {
      expect(textLength('hello   world')).toBe(11);
    });

    it('should return 0 for empty input', () => {
      expect(textLength('')).toBe(0);
      expect(textLength(null)).toBe(0);
      expect(textLength(undefined)).toBe(0);
    });

    it('should handle only whitespace and tags', () => {
      expect(textLength('<p> </p>')).toBe(0);
    });
  });

  describe('getCampaignReadiness', () => {
    it('should return 0% for empty campaign', () => {
      const result = getCampaignReadiness({});
      expect(result.percent).toBe(0);
      expect(result.earned).toBe(0);
      expect(result.total).toBe(14);
    });

    it('should return 100% for fully complete camelCase campaign', () => {
      const campaign = {
        id: '1',
        title: 'My Campaign',
        description: 'A'.repeat(150),
        problemStatement: 'Problem '.repeat(10),
        solution: 'Solution '.repeat(10),
        mainImageUrl: 'https://example.com/image.jpg',
        targetAmount: 100000,
        minimumInvestment: 1000,
        financialProjections: 'Finance '.repeat(10),
        teamInformation: 'Team '.repeat(15),
        milestones: [
          { title: 'Milestone 1', description: 'First' },
          { title: 'Milestone 2', description: 'Second' },
        ],
      };
      const result = getCampaignReadiness(campaign);
      expect(result.percent).toBe(100);
      expect(result.earned).toBe(14);
    });

    it('should handle snake_case API response', () => {
      const campaign = {
        id: '1',
        title: 'My Campaign',
        description: 'A'.repeat(150),
        problem_statement: 'Problem '.repeat(10),
        solution: 'Solution '.repeat(10),
        main_image_url: 'https://example.com/image.jpg',
        target_amount: 100000,
        minimum_investment: 1000,
        financial_projections: 'Finance '.repeat(10),
        team_information: 'Team '.repeat(15),
        milestone_count: 2,
      };
      const result = getCampaignReadiness(campaign);
      expect(result.percent).toBe(100);
    });

    it('should not count data: image URLs', () => {
      const campaign = {
        id: '1',
        title: 'My Campaign',
        description: 'A'.repeat(150),
        problemStatement: 'Problem '.repeat(10),
        solution: 'Solution '.repeat(10),
        mainImageUrl: 'data:image/svg+xml;base64,PHN2Z...',
        targetAmount: 100000,
        minimumInvestment: 1000,
        financialProjections: 'Finance '.repeat(10),
        teamInformation: 'Team '.repeat(15),
        milestones: [
          { title: 'Milestone 1' },
          { title: 'Milestone 2' },
        ],
      };
      const result = getCampaignReadiness(campaign);
      // All complete except cover (2 points), so 14 - 2 = 12 out of 14
      expect(result.earned).toBe(12);
      expect(result.percent).toBe(86); // Math.round(12/14*100)
    });

    it('should handle HTML-only description', () => {
      const campaign = {
        id: '1',
        title: 'My Campaign',
        description: '<p> </p>',
        problemStatement: 'Problem '.repeat(10),
        solution: 'Solution '.repeat(10),
        mainImageUrl: 'https://example.com/image.jpg',
        targetAmount: 100000,
        minimumInvestment: 1000,
        financialProjections: 'Finance '.repeat(10),
        teamInformation: 'Team '.repeat(15),
        milestone_count: 2,
      };
      const result = getCampaignReadiness(campaign);
      // Summary not met (< 150 chars after stripping)
      const summaryCheck = result.checks.find(c => c.key === 'summary');
      expect(summaryCheck.done).toBe(false);
    });

    it('should use milestone_count field when present', () => {
      const campaign = {
        id: '1',
        title: 'My Campaign',
        description: 'A'.repeat(150),
        problemStatement: 'Problem '.repeat(10),
        solution: 'Solution '.repeat(10),
        mainImageUrl: 'https://example.com/image.jpg',
        targetAmount: 100000,
        minimumInvestment: 1000,
        financialProjections: 'Finance '.repeat(10),
        teamInformation: 'Team '.repeat(15),
        milestone_count: 2,
      };
      const result = getCampaignReadiness(campaign);
      const milestonesCheck = result.checks.find(c => c.key === 'milestones');
      expect(milestonesCheck.done).toBe(true);
    });

    it('should require at least 2 milestones', () => {
      const campaign = {
        id: '1',
        title: 'My Campaign',
        description: 'A'.repeat(150),
        problemStatement: 'Problem '.repeat(10),
        solution: 'Solution '.repeat(10),
        mainImageUrl: 'https://example.com/image.jpg',
        targetAmount: 100000,
        minimumInvestment: 1000,
        financialProjections: 'Finance '.repeat(10),
        teamInformation: 'Team '.repeat(15),
        milestones: [{ title: 'Only one' }],
      };
      const result = getCampaignReadiness(campaign);
      const milestonesCheck = result.checks.find(c => c.key === 'milestones');
      expect(milestonesCheck.done).toBe(false);
    });

    it('should include all check metadata', () => {
      const result = getCampaignReadiness({});
      expect(result.checks).toHaveLength(10);
      expect(result.checks[0]).toHaveProperty('key');
      expect(result.checks[0]).toHaveProperty('label');
      expect(result.checks[0]).toHaveProperty('weight');
      expect(result.checks[0]).toHaveProperty('done');
      expect(result.checks[0]).toHaveProperty('section');
    });

    it('should have correct check order and keys', () => {
      const result = getCampaignReadiness({});
      const keys = result.checks.map(c => c.key);
      expect(keys).toEqual([
        'cover',
        'title',
        'summary',
        'problem',
        'solution',
        'milestones',
        'goal',
        'minimum',
        'financials',
        'team',
      ]);
    });

    // Fixture comment block for backend sync verification
    /*
    Frontend/Backend Test Fixtures (for manual sync verification):
    
    1. Empty campaign: {} → 0%
    2. Full camelCase:
       {
         title: 'My Campaign',
         description: 'A'.repeat(150),
         problemStatement: 'Problem '.repeat(10),
         solution: 'Solution '.repeat(10),
         mainImageUrl: 'https://example.com/image.jpg',
         targetAmount: 100000,
         minimumInvestment: 1000,
         financialProjections: 'Finance '.repeat(10),
         teamInformation: 'Team '.repeat(15),
         milestones: [{ title: 'M1' }, { title: 'M2' }]
       } → 100%
    3. snake_case variant with milestone_count: 2 → 100%
    4. data: URL as cover → 86% (12/14 earned)
    5. HTML-only description '<p> </p>' → summary not done
    6. Single milestone → milestones not done
    */
  });
});
