// Typed, unauthenticated GitHub REST client for public profile data.

export interface GhUser {
  readonly login: string;
  readonly name: string | null;
  readonly avatar_url: string;
  readonly html_url: string;
  readonly bio: string | null;
  readonly company: string | null;
  readonly location: string | null;
  readonly blog: string | null;
  readonly public_repos: number;
  readonly followers: number;
  readonly following: number;
  readonly created_at: string;
  readonly type: string;
}

export interface GhRepo {
  readonly name: string;
  readonly full_name: string;
  readonly html_url: string;
  readonly description: string | null;
  readonly fork: boolean;
  readonly archived?: boolean;
  readonly language: string | null;
  readonly stargazers_count: number;
  readonly forks_count: number;
  readonly size: number; // KB
  readonly created_at: string;
  readonly pushed_at: string | null;
  readonly topics?: readonly string[];
  readonly license?: { readonly spdx_id: string | null } | null;
}

export interface GhEvent {
  readonly type: string;
  readonly created_at: string;
  readonly repo: { readonly name: string };
}

export interface ProfileData {
  readonly user: GhUser;
  readonly repos: GhRepo[];
  readonly events: GhEvent[];
  /** True when the user owns more repositories than we fetched (API page cap). */
  readonly reposTruncated: boolean;
  readonly fetchedAt: string;
}

export type ErrorKind = 'invalid' | 'not-found' | 'rate-limit' | 'network' | 'unknown';

export class GitHubError extends Error {
  constructor(
    readonly kind: ErrorKind,
    message: string,
    readonly resetAt: Date | null = null,
  ) {
    super(message);
    this.name = 'GitHubError';
  }
}

const USER_RE = /^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}$/;

/** Accepts "octocat", "@octocat" or "https://github.com/octocat". */
export function parseUsername(raw: string): string {
  const s = raw
    .trim()
    .replace(/^@/, '')
    .replace(/^(https?:\/\/)?(www\.)?github\.com\//i, '')
    .replace(/[/?#].*$/, '');
  if (!USER_RE.test(s)) throw new GitHubError('invalid', 'Nom d’utilisateur GitHub invalide.');
  return s;
}

type Fetcher = (url: string, init?: RequestInit) => Promise<Response>;

const API = 'https://api.github.com';
const MAX_REPO_PAGES = 3; // 300 repositories
const MAX_EVENT_PAGES = 3; // GitHub serves at most 300 public events from the last 90 days
const TTL = 60 * 60 * 1000;

export class GitHubClient {
  constructor(
    private readonly fetcher: Fetcher = (u, i) => fetch(u, i),
    private readonly storage: Storage | null = safeStorage(),
  ) {}

  async loadProfile(username: string, onStep?: (s: string) => void): Promise<ProfileData> {
    const key = `devdna:v1:${username.toLowerCase()}`;
    const cached = this.read(key);
    if (cached) return cached;

    onStep?.('Profil');
    const user = await this.json<GhUser>(`/users/${username}`);

    onStep?.('Dépôts publics');
    const repos: GhRepo[] = [];
    let page = 1;
    for (; page <= MAX_REPO_PAGES; page++) {
      const batch = await this.json<GhRepo[]>(`/users/${username}/repos?per_page=100&type=owner&sort=pushed&page=${page}`);
      repos.push(...batch);
      if (batch.length < 100) break;
    }
    const reposTruncated = repos.length < user.public_repos && page > MAX_REPO_PAGES;

    onStep?.('Activité publique récente');
    const events: GhEvent[] = [];
    for (let p = 1; p <= MAX_EVENT_PAGES; p++) {
      let batch: GhEvent[];
      try {
        batch = await this.json<GhEvent[]>(`/users/${username}/events/public?per_page=100&page=${p}`);
      } catch (err) {
        // GitHub answers 422 past the last available page; stop quietly. Rate limits still surface.
        if (err instanceof GitHubError && err.kind === 'rate-limit') throw err;
        break;
      }
      events.push(...batch);
      if (batch.length < 100) break;
    }

    const data: ProfileData = { user, repos, events, reposTruncated, fetchedAt: new Date().toISOString() };
    this.write(key, data);
    return data;
  }

  private async json<T>(path: string): Promise<T> {
    let res: Response;
    try {
      res = await this.fetcher(API + path, { headers: { Accept: 'application/vnd.github+json' } });
    } catch {
      throw new GitHubError('network', 'Connexion à GitHub impossible. Vérifie ta connexion.');
    }
    if (res.ok) return (await res.json()) as T;
    let message = '';
    try {
      message = String(((await res.clone().json()) as { message?: unknown }).message ?? '');
    } catch {
      /* non-JSON body */
    }
    const remaining = res.headers.get('x-ratelimit-remaining');
    if (res.status === 429 || (res.status === 403 && (remaining === '0' || /rate limit/i.test(message)))) {
      const reset = res.headers.get('x-ratelimit-reset');
      throw new GitHubError(
        'rate-limit',
        'Limite de l’API GitHub atteinte (60 requêtes par heure sans compte).',
        reset ? new Date(Number(reset) * 1000) : null,
      );
    }
    if (res.status === 404) throw new GitHubError('not-found', 'Ce compte GitHub n’existe pas.');
    throw new GitHubError('unknown', `Erreur GitHub inattendue (${res.status}).`);
  }

  private read(key: string): ProfileData | null {
    try {
      const raw = this.storage?.getItem(key);
      if (!raw) return null;
      const v = JSON.parse(raw) as { t: number; d: ProfileData };
      return Date.now() - v.t < TTL ? v.d : null;
    } catch {
      return null;
    }
  }

  private write(key: string, d: ProfileData): void {
    try {
      this.storage?.setItem(key, JSON.stringify({ t: Date.now(), d }));
    } catch {
      /* optional cache */
    }
  }
}

function safeStorage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}
