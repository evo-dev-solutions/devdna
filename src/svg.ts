import { fmtNum, getLang, locale, t as tr, tn } from './i18n';

const pct = (share: number, digits: number): string =>
  `${(share * 100).toLocaleString(locale(), { minimumFractionDigits: digits, maximumFractionDigits: digits })}${getLang() === 'fr' ? '\u202f' : ''}%`;
// Pure SVG string builders (no DOM): helix, charts and shareable cards. Testable in Node.
import type { Gene, Profile } from './analyze';

export interface Theme {
  readonly id: string;
  readonly label: string;
  readonly bg: readonly [string, string];
  readonly ink: string;
  readonly muted: string;
  readonly accent: string;
  readonly panel: string;
  readonly font: string;
  readonly display: string;
}

const SANS = "Inter, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
const SERIF = "'Iowan Old Style', 'Palatino Linotype', Palatino, Georgia, ui-serif, serif";
const MONO = "'JetBrains Mono', ui-monospace, 'SF Mono', Menlo, Consolas, monospace";

export const THEMES: readonly Theme[] = [
  {
    id: 'nebula',
    get label() {
      return tr('theme.nebula');
    },
    bg: ['#0d0a24', '#24104a'],
    ink: '#f4f0ff',
    muted: '#a99fd6',
    accent: '#ff6ad5',
    panel: 'rgba(255,255,255,0.06)',
    font: SANS,
    display: SERIF,
  },
  {
    id: 'paper',
    get label() {
      return tr('theme.paper');
    },
    bg: ['#f7f2e8', '#efe6d4'],
    ink: '#1f1b14',
    muted: '#6e6556',
    accent: '#c8423b',
    panel: 'rgba(31,27,20,0.05)',
    font: SANS,
    display: SERIF,
  },
  {
    id: 'terminal',
    get label() {
      return tr('theme.terminal');
    },
    bg: ['#050b07', '#0b1a10'],
    ink: '#c6ffd2',
    muted: '#5f9a6c',
    accent: '#3dff7a',
    panel: 'rgba(61,255,122,0.06)',
    font: MONO,
    display: MONO,
  },
  {
    id: 'sunset',
    get label() {
      return tr('theme.sunset');
    },
    bg: ['#2a0c33', '#7a1f3d'],
    ink: '#fff4ec',
    muted: '#f2b8a8',
    accent: '#ffb347',
    panel: 'rgba(255,255,255,0.08)',
    font: SANS,
    display: SERIF,
  },
];

export function themeById(id: string | null | undefined): Theme {
  return THEMES.find((t) => t.id === id) ?? (THEMES[0] as Theme);
}

const ESC: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s: string): string => s.replace(/[&<>"']/g, (c) => ESC[c] ?? c);
const n = (v: number): string => (Math.round(v * 10) / 10).toString();
const fr = fmtNum;

export function truncate(s: string, max: number): string {
  return s.length <= max ? s : s.slice(0, Math.max(0, max - 1)).trimEnd() + '…';
}

// ---------------------------------------------------------------------------
// Helix
// ---------------------------------------------------------------------------
export interface Rung {
  readonly gene: Gene;
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  readonly depth: number; // -1 (back) .. 1 (front)
  readonly width: number;
}

export interface HelixOptions {
  readonly length: number; // along the axis
  readonly amplitude: number; // half the helix width
  readonly phase: number;
  readonly orientation: 'vertical' | 'horizontal';
  readonly origin: readonly [number, number]; // axis start point
  readonly turns?: number;
}

/** Geometry of the double helix: one rung (base pair) per gene, plus the two backbone polylines. */
export function helixGeometry(genes: readonly Gene[], o: HelixOptions): { rungs: Rung[]; strandA: string; strandB: string } {
  const count = Math.max(1, genes.length);
  const turns = o.turns ?? Math.max(1.5, count / 10);
  const step = o.length / count;
  const pos = (t: number, side: 1 | -1): [number, number] => {
    const along = t * step + step / 2;
    const angle = (t / count) * turns * Math.PI * 2 + o.phase;
    const across = Math.sin(angle) * o.amplitude * side;
    return o.orientation === 'vertical'
      ? [o.origin[0] + across, o.origin[1] + along]
      : [o.origin[0] + along, o.origin[1] + across];
  };
  const rungs: Rung[] = genes.map((gene, i) => {
    const [x1, y1] = pos(i, 1);
    const [x2, y2] = pos(i, -1);
    const angle = (i / count) * turns * Math.PI * 2 + o.phase;
    return { gene, x1, y1, x2, y2, depth: Math.cos(angle), width: 2 + gene.strength * 5 };
  });
  const strand = (side: 1 | -1): string => {
    const pts: string[] = [];
    const samples = count * 4;
    for (let s = 0; s <= samples; s++) {
      const [x, y] = pos((s / samples) * count - 0.5, side);
      pts.push(`${n(x)},${n(y)}`);
    }
    return pts.join(' ');
  };
  return { rungs, strandA: strand(1), strandB: strand(-1) };
}

export function helixSvg(genes: readonly Gene[], o: HelixOptions, t: Theme, opts: { interactive?: boolean } = {}): string {
  const g = helixGeometry(genes, o);
  const sorted = [...g.rungs].sort((a, b) => a.depth - b.depth); // back to front
  const rung = (r: Rung): string => {
    const k = 0.35 + 0.65 * ((r.depth + 1) / 2);
    const mx = (r.x1 + r.x2) / 2;
    const my = (r.y1 + r.y2) / 2;
    const attrs = opts.interactive
      ? ` data-i="${g.rungs.indexOf(r)}" data-repo="${esc(r.gene.repo.name)}" tabindex="0" role="button" aria-label="${esc(r.gene.repo.name)}"`
      : '';
    const glow = r.gene.recent ? ` filter="url(#glow)"` : '';
    return (
      `<g class="bp"${attrs} opacity="${n(k)}"${glow}>` +
      `<line x1="${n(r.x1)}" y1="${n(r.y1)}" x2="${n(mx)}" y2="${n(my)}" stroke="${r.gene.color}" stroke-width="${n(r.width)}" stroke-linecap="round"/>` +
      `<line x1="${n(mx)}" y1="${n(my)}" x2="${n(r.x2)}" y2="${n(r.y2)}" stroke="${t.accent}" stroke-opacity="0.55" stroke-width="${n(r.width * 0.7)}" stroke-linecap="round"/>` +
      `<circle cx="${n(r.x1)}" cy="${n(r.y1)}" r="${n(1.6 + r.width * 0.55)}" fill="${r.gene.color}"/>` +
      `<circle cx="${n(r.x2)}" cy="${n(r.y2)}" r="${n(1.2 + r.width * 0.4)}" fill="${t.ink}" fill-opacity="0.7"/></g>`
    );
  };
  return (
    `<polyline class="strand-a" points="${g.strandA}" fill="none" stroke="${t.ink}" stroke-opacity="0.35" stroke-width="2"/>` +
    `<polyline class="strand-b" points="${g.strandB}" fill="none" stroke="${t.accent}" stroke-opacity="0.35" stroke-width="2"/>` +
    sorted.map(rung).join('')
  );
}

/** Updates an existing interactive helix in place (keeps hover/focus targets alive between frames). */
export function updateHelix(root: Element, genes: readonly Gene[], o: HelixOptions): void {
  const g = helixGeometry(genes, o);
  root.querySelector('.strand-a')?.setAttribute('points', g.strandA);
  root.querySelector('.strand-b')?.setAttribute('points', g.strandB);
  const groups = new Map<number, Element>();
  root.querySelectorAll('[data-i]').forEach((el) => groups.set(Number(el.getAttribute('data-i')), el));
  g.rungs.forEach((r, i) => {
    const el = groups.get(i);
    if (!el) return;
    const [a, b, c1, c2] = Array.from(el.children);
    const mx = n((r.x1 + r.x2) / 2);
    const my = n((r.y1 + r.y2) / 2);
    a?.setAttribute('x1', n(r.x1));
    a?.setAttribute('y1', n(r.y1));
    a?.setAttribute('x2', mx);
    a?.setAttribute('y2', my);
    b?.setAttribute('x1', mx);
    b?.setAttribute('y1', my);
    b?.setAttribute('x2', n(r.x2));
    b?.setAttribute('y2', n(r.y2));
    c1?.setAttribute('cx', n(r.x1));
    c1?.setAttribute('cy', n(r.y1));
    c2?.setAttribute('cx', n(r.x2));
    c2?.setAttribute('cy', n(r.y2));
    el.setAttribute('opacity', n(0.35 + 0.65 * ((r.depth + 1) / 2)));
  });
  // Paint back-to-front.
  [...g.rungs.keys()]
    .sort((x, y) => (g.rungs[x]?.depth ?? 0) - (g.rungs[y]?.depth ?? 0))
    .forEach((i) => {
      const el = groups.get(i);
      if (el) root.appendChild(el);
    });
}

const DEFS = `<defs><filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`;

// ---------------------------------------------------------------------------
// Charts
// ---------------------------------------------------------------------------
export function languageBar(p: Profile, x: number, y: number, w: number, h: number, t: Theme, max = 6): string {
  let cx = x;
  const top = p.languages.slice(0, max);
  const rest = p.languages.slice(max).reduce((s, l) => s + l.share, 0);
  const segs = top.map((l) => {
    const sw = l.share * w;
    const r = `<rect x="${n(cx)}" y="${y}" width="${n(Math.max(0, sw - 2))}" height="${h}" rx="${h / 2}" fill="${l.color}"><title>${esc(l.name)} ${pct(l.share, 1)}</title></rect>`;
    cx += sw;
    return r;
  });
  if (rest > 0)
    segs.push(
      `<rect x="${n(cx)}" y="${y}" width="${n(Math.max(0, rest * w - 2))}" height="${h}" rx="${h / 2}" fill="${t.muted}" opacity="0.5"/>`,
    );
  if (p.languages.length === 0) segs.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${t.panel}"/>`);
  return segs.join('');
}

export function languageLegend(p: Profile, x: number, y: number, t: Theme, size: number, max = 5, colWidth = 170): string {
  return p.languages
    .slice(0, max)
    .map((l, i) => {
      const lx = x + i * colWidth;
      return (
        `<circle cx="${lx + 6}" cy="${y - size * 0.35}" r="6" fill="${l.color}"/>` +
        `<text x="${lx + 18}" y="${y}" font-size="${size}" fill="${t.ink}">${esc(truncate(l.name, 14))} <tspan fill="${t.muted}">${pct(l.share, 0)}</tspan></text>`
      );
    })
    .join('');
}

/** Bar chart of repositories created per year. */
export function yearsChart(p: Profile, w: number, h: number, t: Theme): string {
  const years = p.years;
  const max = Math.max(1, ...years.map((y) => y.created));
  const bw = w / Math.max(1, years.length);
  const bars = years
    .map((y, i) => {
      const bh = (y.created / max) * (h - 22);
      const x = i * bw;
      const label =
        years.length <= 14 || i % 2 === 0
          ? `<text x="${n(x + bw / 2)}" y="${h - 4}" font-size="10" text-anchor="middle" fill="${t.muted}">${String(y.year).slice(2)}</text>`
          : '';
      return `<rect x="${n(x + bw * 0.15)}" y="${n(h - 18 - bh)}" width="${n(bw * 0.7)}" height="${n(Math.max(bh, y.created ? 2 : 0))}" rx="2" fill="${t.accent}"><title>${tn('chart.yearTip', y.created, { year: y.year })}</title></rect>${label}`;
    })
    .join('');
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="${esc(tr('chart.years'))}">${bars}</svg>`;
}

/** 13-week strip of public events (GitHub only exposes the last 90 days). */
export function activityStrip(p: Profile, t: Theme, cell = 13, gap = 3): string {
  const days = p.days;
  const max = Math.max(1, ...days.map((d) => d.count));
  const first = new Date(days[0]?.date ?? Date.now());
  const offset = (first.getUTCDay() + 6) % 7; // Monday = 0
  const cols = Math.ceil((days.length + offset) / 7);
  const w = cols * (cell + gap);
  const h = 7 * (cell + gap);
  const rects = days
    .map((d, i) => {
      const k = i + offset;
      const x = Math.floor(k / 7) * (cell + gap);
      const y = (k % 7) * (cell + gap);
      const level = d.count === 0 ? 0 : 0.25 + 0.75 * (d.count / max);
      const fill = d.count === 0 ? t.panel : t.accent;
      return `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="3" fill="${fill}" fill-opacity="${d.count === 0 ? 1 : n(level)}"><title>${tn('chart.dayTip', d.count, { date: d.date })}</title></rect>`;
    })
    .join('');
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(tr('chart.activity'))}">${rects}</svg>`;
}

// ---------------------------------------------------------------------------
// Cards
// ---------------------------------------------------------------------------
export type CardFormat = 'social' | 'readme';

export const CARD_SIZES: Readonly<Record<CardFormat, readonly [number, number]>> = {
  social: [1200, 630],
  readme: [840, 280],
};

function avatarBlock(avatar: string | null, cx: number, cy: number, r: number, t: Theme, initials: string): string {
  const clip = `<clipPath id="av"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath>`;
  const img = avatar
    ? `<image href="${esc(avatar)}" x="${cx - r}" y="${cy - r}" width="${r * 2}" height="${r * 2}" clip-path="url(#av)" preserveAspectRatio="xMidYMid slice"/>`
    : `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${t.panel}"/><text x="${cx}" y="${cy + r * 0.35}" font-size="${r}" text-anchor="middle" fill="${t.ink}">${esc(initials)}</text>`;
  return `<defs>${clip}</defs>${img}<circle cx="${cx}" cy="${cy}" r="${r + 3}" fill="none" stroke="${t.accent}" stroke-width="3"/>`;
}

/**
 * Builds a complete, self-contained card. `avatarDataUrl` should be a data: URL so the SVG can be rasterised
 * without tainting a canvas; pass null to draw initials instead.
 */
export function cardSvg(p: Profile, t: Theme, format: CardFormat, avatarDataUrl: string | null, dateLabel: string): string {
  const [W, H] = CARD_SIZES[format];
  const initials = (p.name.match(/\b\w/g) ?? [p.login.charAt(0)]).slice(0, 2).join('').toUpperCase();
  const bg = `<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t.bg[0]}"/><stop offset="1" stop-color="${t.bg[1]}"/></linearGradient></defs><rect width="${W}" height="${H}" rx="${format === 'readme' ? 18 : 0}" fill="url(#bg)"/>`;
  const head = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="${esc(t.font)}">${DEFS}${bg}`;

  if (format === 'readme') {
    const helix = helixSvg(
      p.genes,
      { length: 300, amplitude: 34, phase: 0.6, orientation: 'horizontal', origin: [510, 140], turns: 2.4 },
      t,
    );
    return (
      head +
      avatarBlock(avatarDataUrl, 70, 82, 40, t, initials) +
      `<text x="128" y="74" font-size="26" font-weight="700" font-family="${esc(t.display)}" fill="${t.ink}">${esc(truncate(p.name, 24))}</text>` +
      `<text x="128" y="100" font-size="15" fill="${t.muted}">@${esc(p.login)}</text>` +
      `<rect x="30" y="140" width="${Math.min(260, 26 + p.archetype.label.length * 9)}" height="30" rx="15" fill="${t.accent}"/>` +
      `<text x="44" y="160" font-size="14" font-weight="700" fill="${t.bg[0]}">${esc(p.archetype.label)}</text>` +
      `<text x="30" y="200" font-size="14" fill="${t.ink}">${esc(tr('cardsvg.line', { repos: fr(p.originals), stars: fr(p.stars), followers: fr(p.followers) }))}</text>` +
      languageBar(p, 30, 222, 440, 10, t, 5) +
      languageLegend(p, 30, 258, t, 12, 4, 110) +
      helix +
      `<text x="${W - 24}" y="${H - 16}" font-size="11" text-anchor="end" fill="${t.muted}">DevDNA · ${esc(dateLabel)}</text>` +
      `</svg>`
    );
  }

  const helix = helixSvg(p.genes, { length: 1080, amplitude: 52, phase: 0.6, orientation: 'horizontal', origin: [60, 520] }, t);
  const stat = (x: number, value: string, label: string): string =>
    `<text x="${x}" y="338" font-size="40" font-weight="700" font-family="${esc(t.display)}" fill="${t.ink}">${esc(value)}</text>` +
    `<text x="${x}" y="364" font-size="16" fill="${t.muted}">${esc(label)}</text>`;
  const traits = p.traits.slice(1, 4).map((tr) => tr.label);
  return (
    head +
    avatarBlock(avatarDataUrl, 130, 140, 70, t, initials) +
    `<text x="236" y="122" font-size="54" font-weight="700" font-family="${esc(t.display)}" fill="${t.ink}">${esc(truncate(p.name, 26))}</text>` +
    `<text x="238" y="160" font-size="22" fill="${t.muted}">@${esc(p.login)}${p.location ? ' · ' + esc(truncate(p.location, 30)) : ''}</text>` +
    `<rect x="236" y="182" width="${26 + p.archetype.label.length * 13}" height="40" rx="20" fill="${t.accent}"/>` +
    `<text x="254" y="209" font-size="20" font-weight="700" fill="${t.bg[0]}">${esc(p.archetype.label)}</text>` +
    (traits.length
      ? `<text x="${270 + p.archetype.label.length * 13}" y="209" font-size="18" fill="${t.muted}">${esc(traits.join(' · '))}</text>`
      : '') +
    (p.bio
      ? `<text x="238" y="266" font-size="19" fill="${t.ink}" fill-opacity="0.85">${esc(truncate(p.bio.replace(/\s+/g, ' '), 82))}</text>`
      : '') +
    stat(60, fr(p.originals), tr('stat.originals')) +
    stat(300, fr(p.stars), tr('stat.stars')) +
    stat(540, fr(p.followers), tr('stat.followers')) +
    stat(780, tn('years', p.yearsOnGitHub), tr('stat.onGitHub')) +
    languageBar(p, 60, 398, 1080, 12, t, 6) +
    languageLegend(p, 60, 440, t, 16, 5, 210) +
    helix +
    `<text x="60" y="${H - 20}" font-size="15" fill="${t.muted}">DevDNA by Evo Dev Solutions</text>` +
    `<text x="${W - 60}" y="${H - 20}" font-size="15" text-anchor="end" fill="${t.muted}">${esc(tr('cardsvg.data', { date: dateLabel }))}</text>` +
    `</svg>`
  );
}
