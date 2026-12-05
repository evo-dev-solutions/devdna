import { analyze, type Profile } from './analyze';
import { GitHubClient, GitHubError, parseUsername } from './github';
import { $, el, toast } from './dom';
import {
  activityStrip,
  CARD_SIZES,
  cardSvg,
  esc,
  helixSvg,
  languageBar,
  THEMES,
  themeById,
  updateHelix,
  yearsChart,
  type CardFormat,
  type HelixOptions,
  type Theme,
} from './svg';

export const EXAMPLES = ['yyx990803', 'torvalds', 'gaearon', 'sindresorhus', 'antfu', 'karpathy', 'tj', 'mitchellh'];
const DEFAULT_USER = 'yyx990803';

const client = new GitHubClient();
const params = new URLSearchParams(location.search);
const state = {
  profile: null as Profile | null,
  theme: themeById(params.get('theme')),
  format: (params.get('format') === 'readme' ? 'readme' : 'social') as CardFormat,
  avatarDataUrl: null as string | null,
  phase: 0,
  token: 0,
};

const fr = (v: number): string => v.toLocaleString('fr-FR');
const dateFr = (d: Date | string): string =>
  new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
const pageTheme = (): Theme => themeById(document.documentElement.dataset.theme === 'light' ? 'paper' : 'nebula');

// ---------------------------------------------------------------------------
// Loading
// ---------------------------------------------------------------------------
function setStatus(html: string | null, error = false): void {
  const s = $('#status');
  s.hidden = html === null;
  s.classList.toggle('error', error);
  if (html !== null) s.innerHTML = html;
}

async function load(username: string, opts: { quiet?: boolean } = {}): Promise<void> {
  const token = ++state.token;
  setStatus(`<span class="spinner" aria-hidden="true"></span>Séquençage de <b>@${esc(username)}</b>…`);
  try {
    const data = await client.loadProfile(username, (step) => {
      if (token === state.token)
        setStatus(`<span class="spinner" aria-hidden="true"></span>Séquençage de <b>@${esc(username)}</b> · ${esc(step)}…`);
    });
    if (token !== state.token) return;
    const profile = analyze(data);
    state.profile = profile;
    state.avatarDataUrl = null;
    setStatus(null);
    render(profile);
    syncUrl();
    if (!opts.quiet)
      $('#profile').scrollIntoView({
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'start',
      });
    void inlineAvatar(profile.avatar, token);
  } catch (err) {
    if (token !== state.token) return;
    if (opts.quiet) {
      setStatus(null);
      return;
    }
    let msg = err instanceof Error ? err.message : String(err);
    if (err instanceof GitHubError && err.kind === 'rate-limit' && err.resetAt) {
      msg += ` Réessaie à ${err.resetAt.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}. Les profils déjà consultés restent disponibles grâce au cache.`;
    }
    setStatus(`<b>Impossible de séquencer @${esc(username)}.</b> ${esc(msg)}`, true);
  }
}

/** Fetch the avatar as a data: URL so exported cards are self-contained and canvases stay untainted. */
async function inlineAvatar(url: string, token: number): Promise<void> {
  try {
    const res = await fetch(`${url}${url.includes('?') ? '&' : '?'}s=200`);
    if (!res.ok) return;
    const blob = await res.blob();
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result));
      r.onerror = () => reject(r.error);
      r.readAsDataURL(blob);
    });
    if (token !== state.token) return;
    state.avatarDataUrl = dataUrl;
    renderCard();
  } catch {
    /* initials are used instead */
  }
}

function syncUrl(): void {
  const q = new URLSearchParams();
  if (state.profile) q.set('u', state.profile.login);
  if (state.theme.id !== 'nebula') q.set('theme', state.theme.id);
  if (state.format !== 'social') q.set('format', state.format);
  history.replaceState(null, '', `${location.pathname}${q.toString() ? '?' + q.toString() : ''}`);
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------
function render(p: Profile): void {
  $('#profile').hidden = false;
  document.title = `${p.name} (@${p.login}) — DevDNA`;
  document
    .querySelectorAll<HTMLButtonElement>('#examples button')
    .forEach((b) => b.setAttribute('aria-current', String(b.dataset.user?.toLowerCase() === p.login.toLowerCase())));
  ($('#user-input') as HTMLInputElement).value = p.login;

  const avatar = $<HTMLImageElement>('#avatar');
  avatar.src = p.avatar;
  avatar.alt = `Avatar de ${p.name}`;
  $('#name').textContent = p.name;
  const login = $<HTMLAnchorElement>('#login');
  login.textContent = `@${p.login}`;
  login.href = p.url;
  $('#meta').textContent = [p.location, `sur GitHub depuis ${dateFr(p.joined)}`].filter(Boolean).join(' · ');
  $('#bio').textContent = p.bio ?? '';
  $('#arch-label').textContent = p.archetype.label;
  $('#arch-rule').textContent = `${p.archetype.rule} — ${p.archetype.evidence}`;
  $('#trait-count').textContent = p.traits.length ? `(${p.traits.length} trait${p.traits.length > 1 ? 's' : ''})` : '';
  const traits = $('#traits');
  traits.replaceChildren(
    ...(p.traits.length
      ? p.traits.map((t) => {
          const li = el('li');
          li.innerHTML = `<b>${esc(t.label)}</b><span>${esc(t.rule)} · mesuré : ${esc(t.evidence)}</span>`;
          return li;
        })
      : [el('li', {}, 'Aucun trait atteint : les seuils sont volontairement exigeants.')]),
  );

  $('#stats').innerHTML = [
    [fr(p.originals), 'dépôts originaux'],
    [fr(p.stars), 'étoiles reçues'],
    [fr(p.followers), 'abonnés'],
    [fr(p.forksReceived), 'forks reçus'],
    [fr(p.forks), 'forks réalisés'],
    [`${p.yearsOnGitHub} an${p.yearsOnGitHub > 1 ? 's' : ''}`, 'sur GitHub'],
  ]
    .map(([v, l]) => `<div><dd>${esc(v ?? '')}</dd><dt>${esc(l ?? '')}</dt></div>`)
    .join('');

  const t = pageTheme();
  $('#lang-bar').innerHTML = `<svg viewBox="0 0 600 14" preserveAspectRatio="none">${languageBar(p, 0, 0, 600, 14, t, 8)}</svg>`;
  $('#lang-list').innerHTML = p.languages.length
    ? p.languages
        .slice(0, 8)
        .map(
          (l) =>
            `<li><span class="dot" style="background:${l.color}"></span>${esc(l.name)}<span class="val">${l.repos} dépôt${l.repos > 1 ? 's' : ''} · ${(l.share * 100).toFixed(1).replace('.', ',')} %</span></li>`,
        )
        .join('')
    : '<li class="empty-note">Aucun langage détecté sur les dépôts originaux.</li>';

  $('#years').innerHTML = yearsChart(p, 600, 150, t);
  $('#activity').innerHTML = activityStrip(p, t);
  const totalEvents = p.days.reduce((s, d) => s + d.count, 0);
  const activeDays = p.days.filter((d) => d.count > 0).length;
  $('#activity-sum').textContent = totalEvents
    ? `${fr(totalEvents)} événement${totalEvents > 1 ? 's' : ''} sur ${activeDays} jour${activeDays > 1 ? 's' : ''} actif${activeDays > 1 ? 's' : ''}.`
    : 'Aucune activité publique ces 90 derniers jours.';

  const repoItem = (r: Profile['topRepos'][number], right: string): string =>
    `<li><a href="${esc(r.html_url)}" target="_blank" rel="noopener"><span class="rn">${esc(r.name)}</span><span class="rs">${esc(right)}</span>` +
    `<span class="rd">${esc(r.description ?? r.language ?? '')}</span></a></li>`;
  $('#top-repos').innerHTML = p.topRepos.length
    ? p.topRepos.map((r) => repoItem(r, `★ ${fr(r.stargazers_count)}`)).join('')
    : '<li class="empty-note">Aucun dépôt original public.</li>';
  $('#recent-repos').innerHTML = p.recentRepos.length
    ? p.recentRepos.map((r) => repoItem(r, new Date(r.pushed_at ?? r.created_at).toLocaleDateString('fr-FR'))).join('')
    : '<li class="empty-note">Aucun dépôt récent.</li>';
  $('#topics').innerHTML = p.topics.length
    ? p.topics.map((tp) => `<span>${esc(tp.name)}<b>${tp.count}</b></span>`).join('')
    : '<p class="empty-note">Aucun topic renseigné sur les dépôts.</p>';
  $('#notes').innerHTML = [...p.notes, `Données récupérées le ${dateFr(new Date())}.`].map((n) => `<li>${esc(n)}</li>`).join('');

  renderCard();
  drawHelix();
}

function helixOptions(w: number, h: number): HelixOptions {
  const pad = 26;
  return h > w * 1.3
    ? {
        length: h - pad * 2,
        amplitude: Math.min(w * 0.36, 120),
        phase: state.phase,
        orientation: 'vertical',
        origin: [w / 2, pad],
      }
    : {
        length: w - pad * 2,
        amplitude: Math.min(h * 0.36, 90),
        phase: state.phase,
        orientation: 'horizontal',
        origin: [pad, h / 2],
      };
}

/** Full (re)build: on new profile, theme change or resize. */
function drawHelix(): void {
  const p = state.profile;
  if (!p) return;
  const svg = $('#helix');
  const w = svg.clientWidth || 320;
  const h = svg.clientHeight || 700;
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  const t = pageTheme();
  const body = p.genes.length
    ? helixSvg(p.genes, helixOptions(w, h), t, { interactive: true })
    : `<text x="${w / 2}" y="${h / 2}" text-anchor="middle" fill="${t.muted}" font-size="14">Aucun dépôt original à séquencer</text>`;
  svg.innerHTML = `<defs><filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>${body}`;
}

/** Per-frame animation: move existing elements only. */
function animateHelix(): void {
  const p = state.profile;
  if (!p || !p.genes.length) return;
  const svg = $('#helix');
  updateHelix(svg, p.genes, helixOptions(svg.clientWidth || 320, svg.clientHeight || 700));
}

function renderCard(): void {
  const p = state.profile;
  if (!p) return;
  $('#card-preview').innerHTML = cardSvg(p, state.theme, state.format, state.avatarDataUrl, dateFr(new Date()));
  document
    .querySelectorAll<HTMLButtonElement>('#card-themes button')
    .forEach((b) => b.setAttribute('aria-checked', String(b.dataset.theme === state.theme.id)));
  document
    .querySelectorAll<HTMLButtonElement>('#card-formats button')
    .forEach((b) => b.setAttribute('aria-checked', String(b.dataset.format === state.format)));
}

// ---------------------------------------------------------------------------
// Export
// ---------------------------------------------------------------------------
function currentCardSvg(): string | null {
  const p = state.profile;
  return p ? cardSvg(p, state.theme, state.format, state.avatarDataUrl, dateFr(new Date())) : null;
}

function download(blob: Blob, name: string): void {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}

async function exportPng(): Promise<void> {
  const svg = currentCardSvg();
  const p = state.profile;
  if (!svg || !p) return;
  const [w, h] = CARD_SIZES[state.format];
  const scale = 2;
  const img = new Image();
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('rendu SVG impossible'));
      img.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = w * scale;
    canvas.height = h * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('canvas indisponible');
    ctx.scale(scale, scale);
    ctx.drawImage(img, 0, 0, w, h);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'));
    if (!blob) throw new Error('export PNG impossible');
    download(blob, `devdna-${p.login}-${state.format}.png`);
    toast('Carte PNG téléchargée');
  } catch (err) {
    toast(`Export impossible : ${err instanceof Error ? err.message : String(err)}`);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function exportSvg(): void {
  const svg = currentCardSvg();
  if (!svg || !state.profile) return;
  download(new Blob([svg], { type: 'image/svg+xml' }), `devdna-${state.profile.login}-${state.format}.svg`);
  toast('Carte SVG téléchargée');
}

async function copy(text: string, done: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    toast(done);
  } catch {
    toast('Copie impossible : sélectionne le texte manuellement');
  }
}

// ---------------------------------------------------------------------------
// Wiring
// ---------------------------------------------------------------------------
const tooltip = $('#tooltip');
function showRepoTip(target: Element, x: number, y: number): void {
  const name = target.closest('[data-repo]')?.getAttribute('data-repo');
  const gene = state.profile?.genes.find((g) => g.repo.name === name);
  if (!gene) {
    tooltip.hidden = true;
    return;
  }
  const r = gene.repo;
  tooltip.innerHTML =
    `<b>${esc(r.name)}</b><span>${esc(r.language ?? 'Langage non détecté')} · ★ ${fr(r.stargazers_count)} · créé le ${new Date(r.created_at).toLocaleDateString('fr-FR')}</span>` +
    (r.description ? `<br>${esc(r.description)}` : '');
  tooltip.hidden = false;
  tooltip.style.left = `${Math.min(x + 14, innerWidth - 320)}px`;
  tooltip.style.top = `${Math.min(y + 14, innerHeight - 120)}px`;
}

const helix = $('#helix');
helix.addEventListener('pointermove', (e) => showRepoTip(e.target as Element, e.clientX, e.clientY));
helix.addEventListener('pointerleave', () => {
  tooltip.hidden = true;
});
helix.addEventListener('click', (e) => {
  const name = (e.target as Element).closest('[data-repo]')?.getAttribute('data-repo');
  const r = state.profile?.genes.find((g) => g.repo.name === name)?.repo;
  if (r) window.open(r.html_url, '_blank', 'noopener');
});
helix.addEventListener('focusin', (e) => {
  const rect = (e.target as Element).getBoundingClientRect();
  showRepoTip(e.target as Element, rect.right, rect.top);
});
helix.addEventListener('focusout', () => {
  tooltip.hidden = true;
});
helix.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const name = (e.target as Element).closest('[data-repo]')?.getAttribute('data-repo');
  const r = state.profile?.genes.find((g) => g.repo.name === name)?.repo;
  if (r) {
    e.preventDefault();
    window.open(r.html_url, '_blank', 'noopener');
  }
});

$('#search').addEventListener('submit', (e) => {
  e.preventDefault();
  try {
    void load(parseUsername(($('#user-input') as HTMLInputElement).value));
  } catch (err) {
    setStatus(
      `<b>${esc(err instanceof Error ? err.message : String(err))}</b> Exemple : torvalds, @gaearon ou https://github.com/antfu.`,
      true,
    );
  }
});

const examples = $('#examples');
for (const u of EXAMPLES) {
  const b = el('button', { type: 'button', 'data-user': u }, `@${u}`);
  b.addEventListener('click', () => void load(u));
  examples.append(b);
}

const themes = $('#card-themes');
for (const t of THEMES) {
  const b = el('button', { role: 'radio', 'data-theme': t.id }, t.label);
  b.addEventListener('click', () => {
    state.theme = t;
    renderCard();
    syncUrl();
  });
  themes.append(b);
}
document.querySelectorAll<HTMLButtonElement>('#card-formats button').forEach((b) =>
  b.addEventListener('click', () => {
    state.format = b.dataset.format === 'readme' ? 'readme' : 'social';
    renderCard();
    syncUrl();
  }),
);

$('#dl-png').addEventListener('click', () => void exportPng());
$('#dl-svg').addEventListener('click', exportSvg);
$('#copy-link').addEventListener('click', () => void copy(location.href, 'Lien copié'));
$('#copy-md').addEventListener('click', () => {
  const p = state.profile;
  if (!p) return;
  const md = `<a href="${location.origin}${location.pathname}?u=${p.login}"><img src="./devdna-${p.login}-readme.svg" alt="DevDNA de @${p.login}" width="840"></a>`;
  void copy(md, 'Code README copié');
});

$('#theme-toggle').addEventListener('click', () => {
  const root = document.documentElement;
  root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
  try {
    localStorage.setItem('devdna:page-theme', root.dataset.theme);
  } catch {
    /* preference not persisted */
  }
  if (state.profile) render(state.profile);
});
try {
  const saved = localStorage.getItem('devdna:page-theme');
  if (saved === 'light' || saved === 'dark') document.documentElement.dataset.theme = saved;
  else if (matchMedia('(prefers-color-scheme: light)').matches) document.documentElement.dataset.theme = 'light';
} catch {
  /* default theme */
}

addEventListener('resize', () => drawHelix());

// Gentle rotation of the helix (paused for reduced motion and while hovering it).
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let hovering = false;
helix.addEventListener('pointerenter', () => {
  hovering = true;
});
helix.addEventListener('pointerleave', () => {
  hovering = false;
});
let last = performance.now();
function tick(now: number): void {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!reduced && !hovering && state.profile && !document.hidden && !helix.contains(document.activeElement)) {
    state.phase += dt * 0.6;
    animateHelix();
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

const initial = params.get('u');
if (initial) {
  try {
    void load(parseUsername(initial));
  } catch {
    void load(DEFAULT_USER, { quiet: true });
  }
} else {
  void load(DEFAULT_USER, { quiet: true });
}

declare global {
  interface Window {
    __devdna?: { state: typeof state };
  }
}
window.__devdna = { state };
