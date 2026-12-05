// Turns raw GitHub data into a developer profile. Everything here is derived from real API fields;
// anything approximate is labelled by the UI using the `notes` returned alongside.
import { languageColor } from './colors';
import type { GhEvent, GhRepo, ProfileData } from './github';

export interface LanguageShare {
  readonly name: string;
  readonly color: string;
  readonly repos: number;
  readonly weight: number; // sum of repository sizes (KB) whose primary language is this one
  readonly share: number; // 0..1 of weight
}

export interface YearBucket {
  readonly year: number;
  readonly created: number;
}

export interface DayBucket {
  readonly date: string; // YYYY-MM-DD (UTC)
  readonly count: number;
}

export interface Trait {
  readonly id: string;
  readonly label: string;
  readonly rule: string; // human-readable criterion, shown in the UI
  readonly evidence: string; // the actual measured value
}

export interface Gene {
  readonly repo: GhRepo;
  readonly color: string;
  readonly strength: number; // 0..1 from stars (log)
  readonly recent: boolean; // pushed in the last 90 days
}

export interface Profile {
  readonly login: string;
  readonly name: string;
  readonly avatar: string;
  readonly url: string;
  readonly bio: string | null;
  readonly location: string | null;
  readonly joined: Date;
  readonly yearsOnGitHub: number;
  readonly followers: number;
  readonly following: number;
  readonly publicRepos: number;
  readonly originals: number;
  readonly forks: number;
  readonly stars: number; // on original repositories
  readonly forksReceived: number;
  readonly languages: LanguageShare[];
  readonly years: YearBucket[];
  readonly days: DayBucket[]; // last 90 days of public events
  readonly eventTypes: Readonly<Record<string, number>>;
  readonly topRepos: GhRepo[];
  readonly recentRepos: GhRepo[];
  readonly topics: { readonly name: string; readonly count: number }[];
  readonly traits: Trait[];
  readonly archetype: Trait;
  readonly genes: Gene[];
  readonly notes: string[];
}

const DAY = 86_400_000;

export function utcDay(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function languageShares(repos: readonly GhRepo[]): LanguageShare[] {
  const acc = new Map<string, { repos: number; weight: number }>();
  for (const r of repos) {
    if (!r.language) continue;
    const cur = acc.get(r.language) ?? { repos: 0, weight: 0 };
    cur.repos += 1;
    cur.weight += Math.max(1, r.size); // tiny repos still count
    acc.set(r.language, cur);
  }
  const total = [...acc.values()].reduce((s, v) => s + v.weight, 0) || 1;
  return [...acc.entries()]
    .map(([name, v]) => ({ name, color: languageColor(name), repos: v.repos, weight: v.weight, share: v.weight / total }))
    .sort((a, b) => b.weight - a.weight);
}

export function yearBuckets(repos: readonly GhRepo[], joined: Date, now: Date): YearBucket[] {
  const first = joined.getUTCFullYear();
  const last = now.getUTCFullYear();
  const counts = new Map<number, number>();
  for (const r of repos) {
    const y = new Date(r.created_at).getUTCFullYear();
    counts.set(y, (counts.get(y) ?? 0) + 1);
  }
  const out: YearBucket[] = [];
  for (let y = first; y <= last; y++) out.push({ year: y, created: counts.get(y) ?? 0 });
  return out;
}

export function dayBuckets(events: readonly GhEvent[], now: Date, days = 90): DayBucket[] {
  const counts = new Map<string, number>();
  for (const e of events) {
    const k = e.created_at.slice(0, 10);
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  const out: DayBucket[] = [];
  const end = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  for (let i = days - 1; i >= 0; i--) {
    const k = utcDay(new Date(end - i * DAY));
    out.push({ date: k, count: counts.get(k) ?? 0 });
  }
  return out;
}

const fmt = (n: number): string => n.toLocaleString('fr-FR');

export function computeTraits(input: {
  originals: readonly GhRepo[];
  forks: number;
  total: number;
  stars: number;
  languages: readonly LanguageShare[];
  events: readonly GhEvent[];
  login: string;
  years: number;
  now: Date;
}): Trait[] {
  const { originals, forks, total, stars, languages, events, login, years, now } = input;
  const traits: Trait[] = [];
  const meaningful = languages.filter((l) => l.share >= 0.03).length;
  const external = events.filter(
    (e) =>
      /PullRequest|Issues|IssueComment|PullRequestReview/.test(e.type) &&
      !e.repo.name.toLowerCase().startsWith(login.toLowerCase() + '/'),
  ).length;
  const recentOld = originals.filter(
    (r) =>
      r.pushed_at &&
      now.getTime() - new Date(r.pushed_at).getTime() < 90 * DAY &&
      now.getTime() - new Date(r.created_at).getTime() > 3 * 365 * DAY,
  ).length;

  if (stars >= 1000)
    traits.push({
      id: 'impact',
      label: 'Rayonnant',
      rule: '≥ 1 000 étoiles sur ses dépôts originaux',
      evidence: `${fmt(stars)} étoiles`,
    });
  if (originals.length >= 30)
    traits.push({
      id: 'builder',
      label: 'Bâtisseur',
      rule: '≥ 30 dépôts originaux publics',
      evidence: `${originals.length} dépôts originaux`,
    });
  if (meaningful >= 5)
    traits.push({
      id: 'polyglot',
      label: 'Polyglotte',
      rule: '≥ 5 langages pesant chacun ≥ 3 %',
      evidence: `${meaningful} langages`,
    });
  if (recentOld >= 2)
    traits.push({
      id: 'maintainer',
      label: 'Mainteneur',
      rule: '≥ 2 dépôts de plus de 3 ans mis à jour ces 90 derniers jours',
      evidence: `${recentOld} dépôts`,
    });
  if (events.length >= 20 && external / events.length >= 0.3) {
    traits.push({
      id: 'collaborator',
      label: 'Collaborateur',
      rule: '≥ 30 % de l’activité récente sur les dépôts d’autres personnes',
      evidence: `${Math.round((external / events.length) * 100)} % de ${events.length} événements`,
    });
  }
  if (events.length >= 50)
    traits.push({
      id: 'active',
      label: 'Très actif',
      rule: '≥ 50 événements publics sur 90 jours',
      evidence: `${events.length} événements`,
    });
  if (total >= 10 && forks / total >= 0.4)
    traits.push({
      id: 'explorer',
      label: 'Explorateur',
      rule: '≥ 40 % de forks parmi ses dépôts',
      evidence: `${Math.round((forks / total) * 100)} % de forks`,
    });
  if (years >= 10)
    traits.push({ id: 'veteran', label: 'Vétéran', rule: 'Compte créé il y a ≥ 10 ans', evidence: `${years} ans sur GitHub` });
  return traits;
}

const FALLBACK: Trait = {
  id: 'rising',
  label: 'En construction',
  rule: 'Aucun critère de profil atteint pour l’instant',
  evidence: 'Chaque dépôt compte',
};

export function analyze(data: ProfileData, now = new Date()): Profile {
  const { user, repos, events } = data;
  const originals = repos.filter((r) => !r.fork);
  const forks = repos.length - originals.length;
  const joined = new Date(user.created_at);
  const yearsOnGitHub = Math.max(0, Math.floor((now.getTime() - joined.getTime()) / (365.25 * DAY)));
  const stars = originals.reduce((s, r) => s + r.stargazers_count, 0);
  const forksReceived = originals.reduce((s, r) => s + r.forks_count, 0);
  const languages = languageShares(originals);

  const topicCounts = new Map<string, number>();
  for (const r of originals) for (const t of r.topics ?? []) topicCounts.set(t, (topicCounts.get(t) ?? 0) + 1);
  const topics = [...topicCounts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, 18);

  const eventTypes: Record<string, number> = {};
  for (const e of events) eventTypes[e.type] = (eventTypes[e.type] ?? 0) + 1;

  const traits = computeTraits({
    originals,
    forks,
    total: repos.length,
    stars,
    languages,
    events,
    login: user.login,
    years: yearsOnGitHub,
    now,
  });

  const maxStars = Math.max(1, ...originals.map((r) => r.stargazers_count));
  const genes: Gene[] = [...originals]
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .slice(-72)
    .map((repo) => ({
      repo,
      color: languageColor(repo.language),
      strength: Math.log1p(repo.stargazers_count) / Math.log1p(maxStars),
      recent: !!repo.pushed_at && now.getTime() - new Date(repo.pushed_at).getTime() < 90 * DAY,
    }));

  const notes: string[] = [
    'Langages : langage principal de chaque dépôt original, pondéré par la taille du dépôt (champ « size » de l’API).',
    'Activité : événements publics des 90 derniers jours, plafonnés à 300 par GitHub. Les contributions privées ne sont pas visibles.',
  ];
  if (data.reposTruncated)
    notes.push(`Seuls les ${repos.length} dépôts mis à jour le plus récemment ont été analysés (sur ${user.public_repos}).`);
  if (originals.length > genes.length) notes.push(`L’hélice montre les ${genes.length} dépôts originaux les plus récents.`);

  return {
    login: user.login,
    name: user.name?.trim() || user.login,
    avatar: user.avatar_url,
    url: user.html_url,
    bio: user.bio,
    location: user.location,
    joined,
    yearsOnGitHub,
    followers: user.followers,
    following: user.following,
    publicRepos: user.public_repos,
    originals: originals.length,
    forks,
    stars,
    forksReceived,
    languages,
    years: yearBuckets(repos, joined, now),
    days: dayBuckets(events, now),
    eventTypes,
    topRepos: [...originals].sort((a, b) => b.stargazers_count - a.stargazers_count).slice(0, 6),
    recentRepos: [...originals]
      .filter((r) => r.pushed_at)
      .sort((a, b) => (b.pushed_at ?? '').localeCompare(a.pushed_at ?? ''))
      .slice(0, 5),
    topics,
    traits,
    archetype: traits[0] ?? FALLBACK,
    genes,
    notes,
  };
}
