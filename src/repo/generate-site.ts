/** Generate a standalone contribution portfolio with no runtime dependencies. */
import { URL } from 'node:url';
import type { ContributionsData, EnrichedContribution } from '../types/index.js';
import { sketchScrollScript } from '../templates/sketch-scroll.js';
import { henryFontCss, henrySketch, henryPoster } from '../templates/henry-assets.js';

function escapeHtml(value: string | number | null | undefined): string {
  return String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function safeUrl(value: string): string {
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) ? escapeHtml(url.href) : '#';
  } catch { return '#'; }
}

const iconPaths = {
  github: '<path fill="currentColor" stroke="none" d="M12 2.2a9.8 9.8 0 0 0-3.1 19.1c.5.1.7-.2.7-.5v-1.7c-2.8.6-3.4-1.2-3.4-1.2-.5-1.1-1.1-1.4-1.1-1.4-.9-.6.1-.6.1-.6 1 .1 1.6 1.1 1.6 1.1.9 1.5 2.4 1.1 2.9.8.1-.7.4-1.1.7-1.4-2.2-.3-4.6-1.1-4.6-4.9 0-1.1.4-2 1.1-2.7-.1-.3-.5-1.3.1-2.7 0 0 .9-.3 2.8 1.1a9.8 9.8 0 0 1 5.2 0c2-1.4 2.8-1.1 2.8-1.1.6 1.4.2 2.4.1 2.7.7.7 1.1 1.6 1.1 2.7 0 3.8-2.3 4.6-4.6 4.9.4.3.8 1 .8 2v2.4c0 .3.2.6.7.5A9.8 9.8 0 0 0 12 2.2Z"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a18 18 0 0 1 0 20 18 18 0 0 1 0-20Z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m3 6 9 7 9-7"/>',
  pin: '<path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  merge: '<circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M6 21V9m3-3a9 9 0 0 1 9 9"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/>',
  code: '<path d="m16 18 6-6-6-6M8 6l-6 6 6 6m6-16-4 20"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Zm0 0v6h6M8 13h8M8 17h6"/>',
  arrow: '<path d="M7 17 17 7M7 7h10v10"/>',
  repo: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/><path d="M8 7h8M8 11h6"/>',
};

function icon(name: keyof typeof iconPaths): string {
  return `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name]}</svg>`;
}

function date(value: string): string {
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? 'Unknown date' : parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

export function generateSite(data: ContributionsData): string {
  const e = escapeHtml;
  const person = data.contributor;
  const name = person.name?.trim() ? person.name : person.username;
  const title = `${name} - Open Source Contributions`;
  const description = `Curated open source contributions by ${name}.`;
  const seen = new Set<string>();
  const contributions = data.contributions.filter(pr => {
    const key = `${pr.repo.toLowerCase()}#${pr.pr_number}`;
    if (!pr.showcase || seen.has(key)) return false;
    seen.add(key);
    return true;
  }).sort((a, b) => Date.parse(b.merged_at) - Date.parse(a.merged_at));
  const organizations = new Map<string, EnrichedContribution[]>();
  for (const pr of contributions) {
    const owner = (pr.repo.split('/')[0] ?? pr.repo).toLowerCase();
    const group = organizations.get(owner) ?? [];
    group.push(pr);
    organizations.set(owner, group);
  }
  const renderContribution = (pr: EnrichedContribution): string => `<article>
    <div class="entry-meta"><a class="repo-link" href="https://github.com/${e(pr.repo.split('/').map(encodeURIComponent).join('/'))}">${icon('repo')}<span>${e(pr.repo.split('/').slice(1).join('/'))}</span></a><span class="merged">${icon('merge')}Merged</span></div>
    <h3><a href="${safeUrl(pr.pr_url)}">${e(pr.pr_title)} ${icon('arrow')}</a><span class="pr-number">#${e(pr.pr_number)}</span></h3>
    ${pr.note ?? pr.repo_description ? `<p class="entry-description">${e(pr.note ?? pr.repo_description)}</p>` : ''}
    <div class="entry-footer"><time datetime="${e(pr.merged_at)}">${icon('calendar')}${e(date(pr.merged_at))}</time>${pr.language ? `<span>${icon('code')}${e(pr.language)}</span>` : ''}<span>${icon('file')}${e(pr.files_changed)} files</span><span class="diff"><span class="added">+${e(pr.additions)} added</span><span>−${e(pr.deletions)} removed</span></span></div>
    ${pr.labels.length ? `<div class="labels">${pr.labels.slice(0, 4).map(label => `<span>${e(label)}</span>`).join('')}</div>` : ''}
  </article>`;
  const rows = Array.from(organizations.entries()).map(([owner, prs], index) => {
    const [first, ...rest] = prs;
    if (!first) return '';
    return `<section class="organization" aria-label="${e(owner)} contributions">
      <header class="organization-header">
        <span class="organization-number">${String(index + 1).padStart(2, '0')}</span>
        <a class="repo-link organization-link" href="https://github.com/${e(encodeURIComponent(owner))}"><span class="repo-logo">${icon('repo')}<img src="https://github.com/${e(encodeURIComponent(owner))}.png?size=80" alt="" width="40" height="40" loading="lazy"></span><span>${e(first.repo.split('/')[0])}</span></a>
        <span class="organization-count">${prs.length} contribution${prs.length === 1 ? '' : 's'}</span>
      </header>
      ${renderContribution(first)}
      ${rest.length ? `<details class="more-contributions"><summary><span class="see-all">See all ${prs.length} contributions ${icon('arrow')}</span><span class="see-less">Show less</span></summary><div class="remaining-contributions">${rest.map(renderContribution).join('')}</div></details>` : ''}
    </section>`;
  }).join('');

  const organizationBadges = Array.from(organizations.keys()).slice(0, 3).map(owner =>
    `<a class="experience-badge" href="https://github.com/${e(encodeURIComponent(owner))}"><span aria-hidden="true"></span>${e(owner)}</a>`
  ).join(' ');
  const organizationAvatars = Array.from(organizations.keys()).slice(0, 3).map(owner =>
    `<img src="https://github.com/${e(encodeURIComponent(owner))}.png?size=64" alt="${e(owner)}" width="32" height="32">`
  ).join('');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="${e(description)}">
<meta property="og:type" content="website">
<meta property="og:title" content="${e(title)}">
<meta property="og:description" content="${e(description)}">
<meta property="og:image" content="https://github.com/${e(encodeURIComponent(person.username))}.png">
<meta name="twitter:card" content="summary">
<title>${e(title)}</title>
<style>
${henryFontCss}
:root {
  font-family: "Courier New", ui-monospace, monospace;
  color: #24231f; background: #f1ebe1; line-height: 1.6;
  --muted: #615b50; --line: #d5ccbd; --green: #326548;
}
* { box-sizing: border-box; }
body { margin: 0; }
a { color: inherit; text-underline-offset: 4px; }
a:hover { color: var(--green); }
a:focus-visible, summary:focus-visible { outline: 2px solid var(--green); outline-offset: 5px; }
.icon { width: 16px; height: 16px; flex-shrink: 0; vertical-align: middle; }
.page-nav { max-width: 1200px; margin: auto; padding: 28px 0 22px; border-bottom: 1px solid var(--line); display: flex; align-items: center; justify-content: space-between; gap: 24px; font-size: 13px; }
.page-nav a { text-decoration: none; }.greeting { font-weight: 700; }nav { display: flex; gap: 28px; }nav a { display: inline-flex; align-items: center; gap: 5px; }
.portfolio { max-width: 1200px; margin: auto; padding-bottom: 36px; }
.sidebar { display: grid; grid-template-columns: minmax(0, 1fr) 320px; align-items: center; gap: 80px; padding: 80px 0 88px; }
.eyebrow { text-transform: uppercase; letter-spacing: 2px; color: var(--muted); font-size: 11px; margin: 0 0 24px; }
.sidebar h1 { font-size: clamp(38px, 5.2vw, 68px); line-height: 1.12; letter-spacing: -3px; margin: 0 0 28px; }
mark { color: inherit; background: linear-gradient(176deg, transparent 23%, #c8d9b9 24%, #c8d9b9 83%, transparent 84%); padding: 0 5px; margin-left: -5px; }
.handle { font-size: 12px; color: var(--muted); text-decoration: none; overflow-wrap: anywhere; }
.bio { max-width: 570px; font-size: 14px; line-height: 1.9; color: var(--muted); margin: 14px 0 26px; overflow-wrap: anywhere; }
.profile-links { display: flex; flex-wrap: wrap; align-items: center; gap: 20px; margin-top: 24px; }
.profile-links a { display: inline-flex; align-items: center; gap: 8px; color: inherit; }
.profile-links .hero-action { padding: 12px 18px; border: 1px solid #34372f; background: #34372f; color: #faf6ee; border-radius: 3px; text-decoration: none; font-size: 12px; }
.profile-links a:not(.hero-action) { padding: 8px; }.location { display: flex; align-items: center; gap: 6px; color: var(--muted); font-size: 11px; margin: 24px 0 0; }
.portrait { transform: rotate(3deg); padding: 12px 12px 16px; border: 1px solid #d8cebd; background: #faf6ee; box-shadow: 5px 9px 0 #ded5c64a; }
.avatar { display: block; width: 100%; height: auto; aspect-ratio: 1; object-fit: cover; filter: grayscale(100%); }
.portrait-caption { display: block; margin-top: 13px; text-align: center; font-size: 10px; color: var(--muted); overflow-wrap: anywhere; }
.content-panel { border-top: 1px solid var(--line); padding-top: 40px; min-width: 0; }
.section-heading { display: flex; align-items: center; justify-content: space-between; gap: 28px; margin-bottom: 32px; }
.section-heading h2 { margin: 0; font-size: 24px; letter-spacing: -1px; line-height: 1.4; }
.section-heading p { font-size: 12px; margin: 8px 0 0; color: var(--muted); }
.stats { display: flex; gap: 32px; flex-shrink: 0; }.stat strong { font-size: 25px; line-height: 1.2; }.stat span { display: flex; align-items: center; gap: 6px; color: var(--muted); font-size: 10px; margin-top: 5px; }.stat .icon { width: 12px; height: 12px; }
.timeline { margin-top: 8px; }
article { padding-left: 42px; }
.entry-meta { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
.merged { display: inline-flex; align-items: center; gap: 4px; color: var(--green); font-size: 10px; white-space: nowrap; }
.merged .icon { width: 12px; height: 12px; }
h3 { display: flex; justify-content: space-between; gap: 14px; font-size: 16px; line-height: 1.6; font-weight: 600; margin: 9px 0 8px; }
h3>a { min-width: 0; overflow-wrap: anywhere; text-decoration: none; }
h3 .icon { width: 12px; height: 12px; color: #8a938a; margin-left: 3px; }
.pr-number { font: 10px/2.5 ui-monospace, SFMono-Regular, Consolas, monospace; color: var(--muted); white-space: nowrap; }
.entry-description { color: var(--muted); font-size: 13px; line-height: 1.8; margin: 0 0 16px; overflow-wrap: anywhere; }
.entry-footer { display: flex; flex-wrap: wrap; gap: 8px 16px; color: var(--muted); font-size: 10px; }
.entry-footer>span, .entry-footer time { display: inline-flex; align-items: center; gap: 5px; }
.entry-footer .icon { width: 12px; height: 12px; }
.entry-footer .diff { gap: 8px; }
.added { color: var(--green); }
.labels { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 14px; }
.labels span { font-size: 10px; color: #626b62; background: #f5f7f3; padding: 2px 7px; border-radius: 4px; }
.more-contributions { margin: 20px 0 0 42px; }
.more-contributions summary { display: inline-flex; cursor: pointer; list-style: none; font-size: 11px; font-weight: 550; color: #485448; border: 1px solid var(--line); border-radius: 6px; padding: 7px 11px; }
.more-contributions summary:hover { background: #f7f8f6; }
.more-contributions summary::-webkit-details-marker { display: none; }
.see-all { display: inline-flex; align-items: center; gap: 6px; }
.see-all .icon { width: 12px; height: 12px; }
.see-less, .more-contributions[open] .see-all { display: none; }
.more-contributions[open] .see-less { display: inline; }
.remaining-contributions article { padding: 24px 0 0; margin-top: 24px; border-top: 1px solid var(--line); }
.empty { padding: 32px 0; font-size: 13px; color: var(--muted); }
footer { display: flex; justify-content: space-between; gap: 16px; border-top: 1px solid var(--line); padding-top: 20px; font-size: 10px; color: var(--muted); }
footer a { text-decoration: none; }

.organization { padding: 28px 0; border-top: 1px solid var(--line); }
.organization-header { display: flex; align-items: center; gap: 12px; margin-bottom: 22px; }
.organization-number { color: var(--muted); font-size: 10px; font-variant-numeric: tabular-nums; }
.repo-link { display: inline-flex; align-items: center; gap: 6px; min-width: 0; text-decoration: none; color: var(--muted); font-size: 11px; }
.repo-link>span:last-child { overflow-wrap: anywhere; }
.repo-link>.icon { width: 13px; height: 13px; }
.organization-link { gap: 10px; font-size: 14px; font-weight: 700; color: inherit; }
.organization-count { margin-left: auto; color: var(--muted); font-size: 11px; white-space: nowrap; }
.repo-logo { position: relative; display: grid; place-items: center; flex-shrink: 0; width: 34px; height: 34px; overflow: hidden; border: 1px solid var(--line); border-radius: 7px; background: #fff; }
.repo-logo>.icon { position: absolute; width: 17px; height: 17px; }
.repo-logo img { position: relative; width: 100%; height: 100%; object-fit: contain; background: #fff; }
.profile-links a:not(.hero-action) { min-width: 40px; min-height: 40px; justify-content: center; border: 1px solid var(--line); border-radius: 5px; }

:root { font-family: 'Courier Prime', 'Courier New', monospace; background: #f1ebe1; color: #1f1b16; --muted: #4b433a; --line: #cbc1b2; --green: #476e3c; }
html { scroll-behavior: smooth; scroll-padding-top: 32px; }
.henry-cover { position: relative; isolation: isolate; display: flex; flex-direction: column; min-height: 760px; height: 100svh; overflow: clip; background: #f1ebe1; }
.henry-cover::after { content: ''; position: absolute; inset: 0; z-index: 1; pointer-events: none; opacity: .45; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.36 0 0 0 0 0.29 0 0 0 0 0.2 0 0 0 0.16 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)'/%3E%3C/svg%3E"); }
.page-nav { position: relative; z-index: 2; max-width: none; margin: 0 clamp(28px,5.9vw,112px); padding: clamp(24px,3.6vh,40px) 0 20px; font-size: clamp(13px,1.2vw,17px); min-height: 100px; }
.greeting { font-weight: 400; }
nav { gap: 32px; }nav a { position: relative; padding: 8px 0; }nav a[aria-current]::after { content: ''; height: 1px; position: absolute; bottom: 4px; left: 0; right: 0; background: currentColor; }nav span { font-size: .78em; color: var(--muted); margin-left: 2px; }
.hero-body { position: relative; z-index: 2; flex: 1; display: flex; align-items: center; padding: 50px clamp(28px,5.9vw,112px) 70px; }
.hero-copy { width: 58%; }
.eyebrow { color: #a27b54; font-size: 13px; letter-spacing: .08em; margin: 0 0 22px; text-transform: uppercase; }
.hero-copy h1 { font-size: clamp(32px,4vw,67px); line-height: 1.12; letter-spacing: -.02em; margin: 0 0 24px; font-weight: 700; }
.marker-highlight { position: relative; z-index: 0; white-space: nowrap; }.marker-highlight svg { position: absolute; left: -.12em; top: .21em; width: calc(100% + .22em); height: .66em; color: #ffae21; opacity: .55; z-index: -1; }
.hero-description { max-width: 46rem; font-size: clamp(14px,1.2vw,17px); line-height: 2.15; color: var(--muted); margin: 0 0 26px; }
.experience-badge { display: inline-flex; align-items: center; gap: .5em; padding: .05em .55em; margin: 2px 0; background: #efdfbf; color: #1f1b16; border-radius: 2px; text-decoration: none; font-size: .85em; }.experience-badge:nth-of-type(2){background:#e4e7d5}.experience-badge:nth-of-type(3){background:#e8dccc}.experience-badge span{width:5px;height:5px;border-radius:50%;background:#aa884d;flex-shrink:0}
.hero-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 22px 40px; margin-top: 24px; font-size: 14px; }
.primary-action { display: inline-flex; align-items: center; gap: 28px; padding: 15px 22px; background: #1f1b16; color: #faf6ee; border: 1px solid #1f1b16; text-decoration: none; border-radius: 2px; }.primary-action:hover { background: #3c342b; color: #faf6ee; }.primary-action span { font-size: 20px; line-height: 1; }
.secondary-action { position: relative; text-decoration: none; padding-bottom: 6px; }.secondary-action svg { position: absolute; bottom: 0; left: 0; width: 100%; height: 7px; }
.hero-proof { display: flex; align-items: center; gap: 20px; margin-top: clamp(40px,7vh,80px); }.hero-proof p { color: var(--muted); font-size: 12px; margin: 0; }.proof-rule { height: 28px; width: 1px; background: var(--line); flex-shrink: 0; }.avatar-stack { display: flex; padding-right: 7px; }.avatar-stack img { width: 34px; height: 34px; object-fit: cover; background: #faf6ee; border: 2px solid #f1ebe1; border-radius: 50%; margin-right: -7px; }
.sketch-frame { position: absolute; inset: 0; container-type: size; pointer-events: none; }.sketch-art { --art-w: max(100cqw, 100cqh * 16 / 9); --art-h: calc(var(--art-w) * 9 / 16); width: var(--art-w); height: var(--art-h); position: absolute; left: clamp(100cqw - var(--art-w), 75cqw - var(--art-w) * .723, 0px); top: calc((100cqh - var(--art-h)) * .35); }.sketch-art video { position: absolute; width: 100%; height: 100%; inset: 0; max-width: none; }
.portfolio { margin: auto; max-width: none; padding: 0 clamp(28px,5.9vw,112px) 36px; }.content-panel { padding-top: 48px; }.section-heading { margin-bottom: 32px; }.section-heading h2 { font-size: 28px; }.organization-link { font-family: inherit; }.organization { padding: 30px 0; }footer { margin-top: 20px; }
@media (min-width: 1600px) { .hero-copy { width: 54%; } }
@media (max-width: 1023px) { .sketch-frame { display: none; }.hero-copy { width: 100%; max-width: 760px; }.henry-cover { height: auto; min-height: 100svh; }.hero-body { padding-top: 70px; padding-bottom: 70px; }.hero-copy h1 { font-size: clamp(36px,6vw,60px); }.hero-description { max-width: 650px; }.page-nav { font-size: 13px; }nav { gap: 20px; } }
@media (max-width: 620px) { .page-nav { margin: 0 22px; flex-wrap: wrap; gap: 8px; padding: 20px 0 16px; }.greeting { width: 100%; }nav { gap: 22px; font-size: 12px; }.hero-body { padding: 48px 22px; }.hero-copy h1 { font-size: clamp(30px,8vw,45px); }.hero-description { font-size: 14px; }.hero-actions { gap: 24px; font-size: 12px; }.hero-proof { gap: 12px; }.hero-proof p { font-size: 11px; }.portfolio { padding: 0 22px 30px; }.section-heading { flex-direction: column; align-items: start; gap: 24px; }.section-heading h2 { font-size: 23px; }.organization-header { gap: 8px; }.organization-link { font-size: 12px; }.organization-count { font-size: 10px; }article { padding-left: 0; }.more-contributions { margin-left: 0; }h3 { font-size: 14px; }footer { flex-direction: column; gap: 8px; } }
@media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } }

@keyframes enter-page { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: translateY(0); } }
@keyframes reveal-sketch { from { opacity: 0; } to { opacity: 1; } }
@keyframes draw-marker { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0 0 0 0); } }
.page-nav { animation: enter-page .65s both; }
.hero-copy > * { animation: enter-page .85s cubic-bezier(.22,1,.36,1) both; }
.hero-copy > :nth-child(1) { animation-delay: .08s; }
.hero-copy > :nth-child(2) { animation-delay: .18s; }
.hero-copy > :nth-child(3) { animation-delay: .28s; }
.hero-copy > :nth-child(4) { animation-delay: .38s; }
.hero-copy > :nth-child(5) { animation-delay: .48s; }
.marker-highlight svg { animation: draw-marker .9s cubic-bezier(.22,1,.36,1) .55s both; }
.sketch-frame { animation: reveal-sketch 1.2s ease .3s both; }
.scroll-reveal { opacity: 0; transform: translateY(20px); transition: opacity .65s ease, transform .65s cubic-bezier(.22,1,.36,1); }
.scroll-reveal.is-visible { opacity: 1; transform: translateY(0); }
.primary-action, .secondary-action, .experience-badge, .more-contributions summary { transition: transform .2s ease, background-color .2s ease, color .2s ease; }
.primary-action:hover, .experience-badge:hover { transform: translateY(-2px); }
.repo-logo { transition: transform .25s ease; }.organization-link:hover .repo-logo { transform: scale(1.06); }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation: none !important; transition: none !important; scroll-behavior: auto !important; }
  .scroll-reveal { opacity: 1; transform: none; }
}
</style>
</head>
<body>
<section class="henry-cover" aria-label="Introduction" id="me">
  <div class="sketch-frame" aria-hidden="true"><div class="sketch-art"><video poster="${henryPoster}" src="${henrySketch}" width="1280" height="720" muted playsinline preload="auto" disablepictureinpicture></video></div></div>
  <header class="page-nav"><a class="greeting" href="#me">Hi, I’m ${e(name)}.</a><nav aria-label="Main navigation"><a href="#me" aria-current="page">Me <span>[m]</span></a><a href="#contributions">Contributions <span>[c]</span></a><a href="${safeUrl(person.profile_url)}">GitHub ${icon('github')}</a></nav></header>
  <div class="hero-body"><div class="hero-copy"><p class="eyebrow">Who am I</p>
    <h1>I build and contribute<br>to <span class="marker-highlight">open source<svg viewBox="0 0 420 65" preserveAspectRatio="none" aria-hidden="true"><path d="M4 12 409 3l7 43L7 61 0 27Z" fill="currentColor"/><path d="m8 9 397 4 10 36L0 55Z" fill="currentColor" opacity=".4"/></svg></span></h1>
    <p class="hero-description">${e(person.bio ?? `I’m ${name}, sharing my work through open source.`)}${person.location ? `<br>Based in ${e(person.location)}.` : ''}${organizationBadges ? `<br>Contributing to ${organizationBadges}.` : ''}</p>
    <div class="hero-actions"><a class="primary-action" href="#contributions">View my contributions <span aria-hidden="true">↗</span></a><a class="secondary-action" href="${safeUrl(person.profile_url)}">More on GitHub<svg viewBox="0 0 180 10" preserveAspectRatio="none" aria-hidden="true"><path d="M2 7Q76 0 178 5M5 8Q97 4 168 8" fill="none" stroke="currentColor" stroke-width="1.3"/></svg></a></div>
    <div class="hero-proof">${organizationAvatars ? `<div class="avatar-stack" aria-label="Organizations contributed to">${organizationAvatars}</div>` : ''}<span class="proof-rule" aria-hidden="true"></span><p>${contributions.length} merged PR${contributions.length === 1 ? '' : 's'} across ${organizations.size} organization${organizations.size === 1 ? '' : 's'}</p></div>
  </div></div>
</section>
<div class="portfolio">
<main class="content-panel">
<section aria-labelledby="contributions">
<div class="section-heading"><div><h2 id="contributions">Open source contributions</h2><p>A curated record of merged pull requests.</p></div>
<div class="stats" aria-label="Contribution summary"><div class="stat"><strong>${contributions.length}</strong><span>${icon('merge')}Merged PRs</span></div><div class="stat"><strong>${organizations.size}</strong><span>${icon('repo')}Organizations</span></div></div></div>
<div class="timeline">${rows || '<p class="empty">No contributions showcased yet.</p>'}</div>
</section>
<footer><span>Last updated ${e(date(data.updated_at))}</span><span>Built with <a href="https://github.com/opensource-showcase/opensource-showcase">opensource-showcase</a></span></footer>
</main>
</div>
<script>${sketchScrollScript}</script>
</body>
</html>`;
}
