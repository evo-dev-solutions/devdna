// E2E harness: static server for dist/ + Chromium with a mocked GitHub API.
import { createServer, type Server } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { chromium, type Browser, type Page } from 'playwright';

const ROOT = join(import.meta.dirname, '../..');
const DIST = join(ROOT, 'dist');
const FIX = join(ROOT, 'tests/fixtures');
const TYPES: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json',
  '.map': 'application/json',
};

export function startServer(): Promise<{ url: string; server: Server }> {
  const server = createServer((req, res) => {
    const path = normalize(decodeURIComponent((req.url ?? '/').split('?')[0] ?? '/'));
    let file = join(DIST, path);
    if (!file.startsWith(DIST)) return void res.writeHead(403).end();
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    if (!existsSync(file)) return void res.writeHead(404).end('not found');
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
    res.end(readFileSync(file));
  });
  return new Promise((resolve) =>
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      const port = typeof addr === 'object' && addr ? addr.port : 0;
      resolve({ url: `http://127.0.0.1:${port}/`, server });
    }),
  );
}

export function launch(): Promise<Browser> {
  return chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
}

const fixture = (name: string): string => readFileSync(join(FIX, name), 'utf8');

// 1x1 transparent PNG used for avatars.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

function events(): string {
  const now = Date.now();
  const list = Array.from({ length: 64 }, (_, i) => ({
    type: i % 3 === 0 ? 'PullRequestEvent' : 'PushEvent',
    created_at: new Date(now - (i % 45) * 86_400_000).toISOString(),
    repo: { name: i % 3 === 0 ? 'someone/else' : 'ada-test/projet-00' },
  }));
  return JSON.stringify(list);
}

/** Mock GitHub so tests are deterministic and never hit the network. */
export async function mockGitHub(page: Page): Promise<void> {
  await page.route('https://api.github.com/**', async (route) => {
    const url = new URL(route.request().url());
    const p = url.pathname;
    const json = (body: string, status = 200, headers: Record<string, string> = {}): Promise<void> =>
      route.fulfill({
        status,
        contentType: 'application/json',
        headers: {
          'access-control-allow-origin': '*',
          'access-control-expose-headers': 'x-ratelimit-remaining, x-ratelimit-reset',
          ...headers,
        },
        body,
      });
    if (p.startsWith('/users/yyx990803')) return route.abort('internetdisconnected');
    if (p.startsWith('/users/limited')) {
      return json('{"message":"API rate limit exceeded"}', 403, {
        'x-ratelimit-remaining': '0',
        'x-ratelimit-reset': String(Math.floor(Date.now() / 1000) + 1800),
      });
    }
    if (p === '/users/ada-test') return json(fixture('user.json'));
    if (p === '/users/ada-test/repos') return json(url.searchParams.get('page') === '1' ? fixture('repos.json') : '[]');
    if (p === '/users/ada-test/events/public') return json(url.searchParams.get('page') === '1' ? events() : '[]');
    return json('{"message":"Not Found"}', 404);
  });
  await page.route('https://avatars.githubusercontent.com/**', (route) =>
    route.fulfill({ status: 200, contentType: 'image/png', headers: { 'access-control-allow-origin': '*' }, body: PNG }),
  );
}

export interface Watched {
  page: Page;
  errors: string[];
}

export async function openPage(browser: Browser, url: string, viewport = { width: 1280, height: 800 }): Promise<Watched> {
  const page = await browser.newPage({ viewport, acceptDownloads: true });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/Failed to load resource|ERR_INTERNET_DISCONNECTED|GPU stall/.test(m.text()))
      errors.push(m.text());
  });
  await mockGitHub(page);
  await page.goto(url);
  return { page, errors };
}
