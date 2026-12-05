import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { analyze, computeTraits, dayBuckets, languageShares, yearBuckets } from '../../src/analyze';
import type { GhEvent, GhRepo, GhUser } from '../../src/github';
import { languageColor, luminance } from '../../src/colors';

const FIX = join(import.meta.dirname, '../fixtures');
const user = JSON.parse(readFileSync(join(FIX, 'user.json'), 'utf8')) as GhUser;
const repos = JSON.parse(readFileSync(join(FIX, 'repos.json'), 'utf8')) as GhRepo[];
const NOW = new Date('2026-12-05T12:00:00Z');

function events(n: number, external = 0): GhEvent[] {
  const out: GhEvent[] = [];
  for (let i = 0; i < n; i++) {
    const d = new Date(NOW.getTime() - (i % 60) * 86_400_000);
    out.push({
      type: i < external ? 'PullRequestEvent' : 'PushEvent',
      created_at: d.toISOString(),
      repo: { name: i < external ? 'other/lib' : 'ada-test/projet-00' },
    });
  }
  return out;
}

const data = { user, repos, events: events(80, 30), reposTruncated: false, fetchedAt: NOW.toISOString() };

describe('analyze', () => {
  const p = analyze(data, NOW);

  test('counts come straight from the API fields', () => {
    assert.equal(p.login, 'ada-test');
    assert.equal(p.publicRepos, 42);
    assert.equal(p.forks, repos.filter((r) => r.fork).length);
    assert.equal(p.originals, repos.length - p.forks);
    assert.equal(
      p.stars,
      repos.filter((r) => !r.fork).reduce((s, r) => s + r.stargazers_count, 0),
    );
    assert.equal(p.followers, 1530);
    assert.equal(p.yearsOnGitHub, 14);
  });

  test('forks are excluded from languages, stars and genes', () => {
    assert.ok(p.genes.every((g) => !g.repo.fork));
    const forkLangs = new Set(repos.filter((r) => r.fork).map((r) => r.name));
    assert.ok(p.topRepos.every((r) => !forkLangs.has(r.name)));
  });

  test('top repositories are sorted by stars, recent ones by push date', () => {
    for (let i = 1; i < p.topRepos.length; i++) assert.ok(p.topRepos[i - 1]!.stargazers_count >= p.topRepos[i]!.stargazers_count);
    for (let i = 1; i < p.recentRepos.length; i++)
      assert.ok((p.recentRepos[i - 1]!.pushed_at ?? '') >= (p.recentRepos[i]!.pushed_at ?? ''));
  });

  test('genes are ordered by creation date with normalised strength', () => {
    for (let i = 1; i < p.genes.length; i++) assert.ok(p.genes[i - 1]!.repo.created_at <= p.genes[i]!.repo.created_at);
    assert.ok(p.genes.every((g) => g.strength >= 0 && g.strength <= 1));
    assert.ok(p.genes.some((g) => g.strength === 1));
    assert.ok(p.genes.some((g) => g.recent));
  });

  test('traits explain themselves with the measured evidence', () => {
    const ids = p.traits.map((t) => t.id);
    assert.ok(ids.includes('impact'));
    assert.ok(ids.includes('builder'));
    assert.ok(ids.includes('veteran'));
    assert.ok(ids.includes('active'));
    assert.ok(ids.includes('collaborator'));
    assert.equal(p.archetype.id, 'impact');
    assert.ok(p.traits.every((t) => t.rule.length > 0 && t.evidence.length > 0));
  });

  test('notes document the data sources', () => {
    assert.ok(p.notes.some((n) => /last 90 days/.test(n)));
    assert.ok(p.notes.some((n) => /weighted by repository size/.test(n)));
  });

  test('truncation is disclosed', () => {
    const t = analyze({ ...data, reposTruncated: true }, NOW);
    assert.ok(t.notes.some((n) => /Only the/.test(n)));
  });

  test('empty accounts degrade gracefully', () => {
    const empty = analyze(
      {
        user: { ...user, public_repos: 0, followers: 0, name: null },
        repos: [],
        events: [],
        reposTruncated: false,
        fetchedAt: '',
      },
      NOW,
    );
    assert.equal(empty.name, 'ada-test');
    assert.equal(empty.genes.length, 0);
    assert.equal(empty.languages.length, 0);
    assert.equal(empty.archetype.id, 'veteran');
    assert.equal(empty.days.length, 90);
  });
});

describe('building blocks', () => {
  test('language shares are weighted by repository size and sum to 1', () => {
    const shares = languageShares([
      { language: 'Rust', size: 300 } as GhRepo,
      { language: 'Go', size: 100 } as GhRepo,
      { language: null, size: 999 } as GhRepo,
    ]);
    assert.deepEqual(
      shares.map((s) => s.name),
      ['Rust', 'Go'],
    );
    assert.ok(Math.abs(shares.reduce((s, l) => s + l.share, 0) - 1) < 1e-9);
    assert.equal(shares[0]?.share, 0.75);
  });

  test('year buckets cover every year from joining until now', () => {
    const y = yearBuckets([{ created_at: '2020-02-01T00:00:00Z' } as GhRepo], new Date('2018-06-01T00:00:00Z'), NOW);
    assert.equal(y[0]?.year, 2018);
    assert.equal(y.at(-1)?.year, 2026);
    assert.equal(y.find((b) => b.year === 2020)?.created, 1);
  });

  test('day buckets are exactly 90 UTC days ending today', () => {
    const d = dayBuckets(events(10), NOW);
    assert.equal(d.length, 90);
    assert.equal(d.at(-1)?.date, '2026-12-05');
    assert.equal(
      d.reduce((s, x) => s + x.count, 0),
      10,
    );
  });

  test('trait thresholds are not met by small accounts', () => {
    const traits = computeTraits({
      originals: [],
      forks: 0,
      total: 0,
      stars: 10,
      languages: [],
      events: [],
      login: 'x',
      years: 2,
      now: NOW,
    });
    assert.deepEqual(traits, []);
  });

  test('colours: known languages and stable fallbacks', () => {
    assert.equal(languageColor('Rust'), '#dea584');
    assert.equal(languageColor('Brainfuck-ish'), languageColor('Brainfuck-ish'));
    assert.match(languageColor('Brainfuck-ish'), /^hsl\(/);
    assert.equal(languageColor(null), '#8b949e');
    assert.ok(luminance('#ffffff') > 0.99 && luminance('#000000') < 0.01);
  });
});

describe('i18n', () => {
  test('English by default, French on request, same keys in both', async () => {
    const { DICTS, detectLang } = await import('../../src/i18n');
    assert.equal(detectLang(''), 'en');
    assert.equal(detectLang('?lang=fr'), 'fr');
    assert.deepEqual(Object.keys(DICTS.fr).sort(), Object.keys(DICTS.en).sort());
  });
  test('plurals follow each language', async () => {
    const { setLang, tn } = await import('../../src/i18n');
    setLang('en', false);
    assert.equal(tn('events', 1), '1 event');
    assert.equal(tn('events', 2), '2 events');
    setLang('fr', false);
    assert.equal(tn('events', 0), '0 événement');
    assert.equal(tn('events', 1234), '1\u202f234 événements');
    setLang('en', false);
  });
});
