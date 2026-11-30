import { describe, expect, it } from 'vitest';
import { generateSite } from '../src/repo/generate-site.js';
import type { ContributionsData } from '../src/types/index.js';

const data: ContributionsData = {
  version: '1.0',
  updated_at: '2026-11-17T00:00:00Z',
  contributor: {
    username: 'developer',
    name: '<Developer & Friends>',
    profile_url: 'https://github.com/developer',
  },
  contributions: [],
};

describe('standalone contribution page', () => {
  it('renders without external runtime dependencies and handles an empty collection', () => {
    const html = generateSite(data);
    expect(html).not.toContain('<script src=');
    expect(html).not.toContain('design-stamp');
    expect(html).not.toContain('autoplay');
    expect(html).toContain("cover.addEventListener('pointermove', event =>");
    expect(html).not.toContain('jsdelivr');
    expect(html).toContain('No contributions showcased yet.');
  });
  it('escapes contributor text in metadata', () => {
    expect(generateSite(data)).toContain('&lt;Developer &amp; Friends&gt; - Open Source Contributions');
    expect(generateSite(data)).not.toContain('<Developer & Friends>');
  });
  it('renders only curated PRs with safe content and static entries', () => {
    const pr = { repo: 'org/project', pr_number: 42, pr_title: '<script>alert(1)</script>',
      pr_url: 'javascript:alert(1)', merged_at: '2026-11-16T00:00:00Z', language: 'TypeScript',
      repo_stars: 100, repo_description: 'Project', labels: ['accessibility'], additions: 12,
      deletions: 3, files_changed: 2, showcase: true };
    const html = generateSite({ ...data, contributions: [pr, { ...pr, showcase: false, pr_title: 'Hidden PR' }] });
    expect(html).not.toContain('<details>');
    expect(html).toContain('class="repo-logo"');
    expect(html).toContain('https://github.com/org.png?size=80');
    expect(html).toContain('<h3>');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('+12 added');
    expect(html).not.toContain('javascript:');
    expect(html).not.toContain('Hidden PR');
  });
  it('groups organizations, deduplicates PRs, and reveals additional contributions only when needed', () => {
    const pr = { repo: 'org/project', pr_number: 42, pr_title: 'Older change',
      pr_url: 'https://github.com/org/project/pull/42', merged_at: '2026-11-16T00:00:00Z', language: null,
      repo_stars: 100, repo_description: null, labels: [], additions: 12,
      deletions: 3, files_changed: 2, showcase: true };
    const html = generateSite({ ...data, contributions: [pr, pr,
      { ...pr, repo: 'org/second-project', pr_title: 'Latest change', merged_at: '2026-11-18T00:00:00Z' },
      { ...pr, repo: 'another/project', pr_title: 'Other organization' },
    ] });
    expect(html.match(/class="organization"/g)).toHaveLength(2);
    expect(html.match(/class="more-contributions"/g)).toHaveLength(1);
    expect(html).toContain('See all 2 contributions');
    expect(html).toContain('2 contributions</span>');
    expect(html).toContain('1 contribution</span>');
    expect(html.match(/Older change/g)).toHaveLength(1);
    expect(html.indexOf('Latest change')).toBeLessThan(html.indexOf('<details'));
    expect(html.indexOf('Older change')).toBeGreaterThan(html.indexOf('<details'));
    expect(html).toContain('organization-number">01</span>');
    expect(html).toContain('organization-number">02</span>');
    expect(html).toContain('<strong>3</strong>');
    expect(html).not.toContain('View pull request');
  });

});
