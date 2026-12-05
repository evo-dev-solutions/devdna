import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { analyze } from '../../src/analyze';
import { GitHubClient, GitHubError, parseUsername, type GhRepo, type GhUser } from '../../src/github';
import { activityStrip, cardSvg, esc, helixGeometry, THEMES, themeById, truncate, yearsChart } from '../../src/svg';

const FIX = join(import.meta.dirname, '../fixtures');
const user = JSON.parse(readFileSync(join(FIX, 'user.json'), 'utf8')) as GhUser;
const repos = JSON.parse(readFileSync(join(FIX, 'repos.json'), 'utf8')) as GhRepo[];
const NOW = new Date('2026-12-05T12:00:00Z');
const profile = analyze({ user, repos, events: [], reposTruncated: false, fetchedAt: '' }, NOW);

/** Minimal well-formedness check: every opened tag is closed in order. */
function wellFormed(svg: string): boolean {
  const stack: string[] = [];
  for (const m of svg.matchAll(/<([/]?)([a-zA-Z][\w:-]*)[^>]*?([/]?)>/g)) {
    const [, close, name, self] = m;
    if (self) continue;
    if (close) {
      if (stack.pop() !== name) return false;
    } else stack.push(name ?? '');
  }
  return stack.length === 0;
}

describe('svg', () => {
  test('helix has one rung per gene, alternating depth', () => {
    const g = helixGeometry(profile.genes, { length: 600, amplitude: 50, phase: 0, orientation: 'vertical', origin: [100, 10] });
    assert.equal(g.rungs.length, profile.genes.length);
    assert.ok(g.rungs.every((r) => Math.abs(r.x1 - 100) <= 50.01 && r.y1 >= 10 && r.y1 <= 610));
    assert.ok(g.rungs.some((r) => r.depth > 0) && g.rungs.some((r) => r.depth < 0));
    assert.ok(g.strandA.split(' ').length > g.rungs.length);
  });

  test('every theme produces a well-formed card in both formats', () => {
    for (const t of THEMES) {
      for (const format of ['social', 'readme'] as const) {
        const svg = cardSvg(profile, t, format, null, '5 décembre 2026');
        assert.ok(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"'), `${t.id}/${format}`);
        assert.ok(wellFormed(svg), `${t.id}/${format} well-formed`);
        assert.ok(!/NaN|undefined/.test(svg), `${t.id}/${format} has no NaN`);
        assert.ok(svg.includes('Ada Test'));
      }
    }
  });

  test('cards embed a provided avatar and escape hostile text', () => {
    const hostile = { ...profile, name: '<script>alert(1)</script>', location: 'A & B' };
    const svg = cardSvg(hostile, themeById('paper'), 'social', 'data:image/png;base64,AAAA', 'x');
    assert.ok(!svg.includes('<script>'));
    assert.ok(svg.includes('&lt;script&gt;'));
    assert.ok(svg.includes('A &amp; B'));
    assert.ok(svg.includes('href="data:image/png;base64,AAAA"'));
  });

  test('charts', () => {
    assert.ok(wellFormed(yearsChart(profile, 600, 150, THEMES[0]!)));
    const strip = activityStrip(profile, THEMES[0]!);
    assert.equal((strip.match(/<rect /g) ?? []).length, 90);
  });

  test('helpers', () => {
    assert.equal(esc(`a<b>"c"&'d'`), 'a&lt;b&gt;&quot;c&quot;&amp;&#39;d&#39;');
    assert.equal(truncate('abcdef', 4), 'abc…');
    assert.equal(truncate('abc', 4), 'abc');
    assert.equal(themeById('nope').id, 'nebula');
  });
});

describe('github client', () => {
  test('parseUsername', () => {
    assert.equal(parseUsername(' @torvalds '), 'torvalds');
    assert.equal(parseUsername('https://github.com/gaearon?tab=repositories'), 'gaearon');
    for (const bad of ['', 'a b', '-dash', 'dash-', 'double--dash', 'x'.repeat(40), '../etc']) {
      assert.throws(
        () => parseUsername(bad),
        (e: unknown) => e instanceof GitHubError && e.kind === 'invalid',
        bad,
      );
    }
  });

  const ok = (body: unknown, status = 200, headers: Record<string, string> = {}): Response =>
    new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });

  test('paginates repositories, stops events at the API limit and caches', async () => {
    const calls: string[] = [];
    const many = Array.from({ length: 100 }, (_, i) => ({ ...repos[0]!, name: `r${i}` }));
    const client = new GitHubClient(async (url) => {
      calls.push(url);
      if (url.endsWith('/users/ada')) return ok({ ...user, public_repos: 150 });
      if (url.includes('/repos?') && /[?&]page=1$/.test(url)) return ok(many);
      if (url.includes('/repos?') && /[?&]page=2$/.test(url)) return ok(many.slice(0, 50));
      if (url.includes('/events/public') && /[?&]page=1$/.test(url))
        return ok(
          Array.from({ length: 100 }, () => ({ type: 'PushEvent', created_at: NOW.toISOString(), repo: { name: 'a/b' } })),
        );
      if (url.includes('/events/public')) return ok({ message: 'In order to keep the API fast…' }, 422);
      return ok({ message: 'Not Found' }, 404);
    }, null);
    const d = await client.loadProfile('ada');
    assert.equal(d.repos.length, 150);
    assert.equal(d.events.length, 100);
    assert.equal(d.reposTruncated, false);
    assert.equal(calls.filter((c) => c.includes('/repos?')).length, 2);
  });

  test('maps errors', async () => {
    const reset = Math.floor(Date.now() / 1000) + 900;
    const cases: [Response, string][] = [
      [ok({ message: 'Not Found' }, 404), 'not-found'],
      [ok({ message: 'API rate limit exceeded' }, 403), 'rate-limit'],
      [ok({}, 403, { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': String(reset) }), 'rate-limit'],
      [ok({}, 500), 'unknown'],
    ];
    for (const [res, kind] of cases) {
      const c = new GitHubClient(async () => res.clone(), null);
      await assert.rejects(c.loadProfile('ada'), (e: unknown) => e instanceof GitHubError && e.kind === kind, kind);
    }
    const offline = new GitHubClient(async () => {
      throw new TypeError('fetch failed');
    }, null);
    await assert.rejects(offline.loadProfile('ada'), (e: unknown) => e instanceof GitHubError && e.kind === 'network');
  });
});
