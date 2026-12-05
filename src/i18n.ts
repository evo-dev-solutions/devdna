// English first, French on demand. Strings marked as HTML are dictionary-only (never user data).
export type Lang = 'en' | 'fr';

const en = {
  'meta.title': 'DevDNA — the genetic code of a GitHub developer',
  'meta.description':
    'Enter a GitHub username: DevDNA turns repositories, languages and public activity into a unique visual identity, a double helix and shareable PNG or SVG cards.',
  skip: 'Skip to content',
  'brand.label': 'DevDNA, home',
  'nav.label': 'Links',
  'theme.label': 'Toggle light or dark theme',
  'theme.title': 'Light / dark theme',
  'lang.label': 'Passer en français',
  'lang.title': 'Français',
  'nav.source': 'Source code ↗',
  'hero.kicker': 'GitHub sequencing',
  'hero.title': 'The genetic code<br />of a developer.',
  'hero.lede':
    'Every repository becomes a gene, every language a colour. DevDNA reads the public activity of a GitHub account and turns it into a unique visual identity, without ever inventing a number.',
  'search.label': 'GitHub username',
  'search.placeholder': 'GitHub username',
  'search.submit': 'Sequence',
  'examples.label': 'Examples',
  'profile.label': 'Profile',
  'helix.label': 'Double helix: one rung per original repository',
  'helix.caption':
    'One rung = one original repository, oldest (top) to newest. Colour: language. Thickness: stars. Glow: updated in the last 90 days.',
  'arch.kicker': 'Dominant profile',
  'traits.why': 'Why this profile?',
  'card.stats': 'Key figures',
  'card.languages': 'Languages',
  'card.years': 'Repositories created per year',
  'card.activity': 'Public activity',
  'card.activitySub': 'last 90 days',
  'card.top': 'Most starred repositories',
  'card.recent': 'Recently active',
  'card.topics': 'Recurring themes',
  'card.topicsSub': 'repository topics',
  'studio.title': 'Your DNA card',
  'studio.themes': 'Card theme',
  'studio.format': 'Format',
  'studio.social': 'Social 1200×630',
  'studio.readme': 'README 840×280',
  'studio.png': 'Download PNG',
  'studio.svg': 'Download SVG',
  'studio.link': 'Copy link',
  'studio.md': 'Copy README code',
  'studio.hint':
    'For your GitHub profile: download the README card (SVG), drop it in your <code>username/username</code> repository, then paste the copied code into your README.',
  'notes.title': 'Sources and limits',
  footer: 'DevDNA is open source (MIT) · Data: public GitHub API, queried from your browser, cached for one hour ·',
  'status.loading': 'Sequencing <b>@{user}</b>…',
  'status.step': 'Sequencing <b>@{user}</b> · {step}…',
  'step.profile': 'profile',
  'step.repos': 'public repositories',
  'step.events': 'recent public activity',
  'status.failed': 'Could not sequence @{user}.',
  'status.retry': ' Try again at {time}. Profiles you already viewed stay available from the cache.',
  'status.example': 'Example: torvalds, @gaearon or https://github.com/antfu.',
  'error.invalid': 'Invalid GitHub username.',
  'error.network': 'Could not reach GitHub. Check your connection.',
  'error.rate-limit': 'GitHub API limit reached (60 requests per hour without an account).',
  'error.not-found': 'This GitHub account does not exist.',
  'error.unknown': 'Unexpected GitHub error ({status}).',
  'avatar.alt': 'Avatar of {name}',
  'meta.since': 'on GitHub since {date}',
  'traits.count.one': '({n} trait)',
  'traits.count.other': '({n} traits)',
  'traits.measured': 'measured',
  'traits.none': 'No trait reached: the thresholds are deliberately demanding.',
  'stat.originals': 'original repositories',
  'stat.stars': 'stars received',
  'stat.followers': 'followers',
  'stat.forksReceived': 'forks received',
  'stat.forks': 'forks made',
  'stat.onGitHub': 'on GitHub',
  'years.one': '{n} year',
  'years.other': '{n} years',
  'lang.repos.one': '{n} repository',
  'lang.repos.other': '{n} repositories',
  'lang.none': 'No language detected on original repositories.',
  'activity.sum': '{events} on {days}.',
  'events.one': '{n} event',
  'events.other': '{n} events',
  'days.one': '{n} active day',
  'days.other': '{n} active days',
  'activity.none': 'No public activity in the last 90 days.',
  'repos.none': 'No original public repository.',
  'recent.none': 'No recent repository.',
  'topics.none': 'No topics set on repositories.',
  'notes.fetched': 'Data fetched on {date}.',
  'helix.empty': 'No original repository to sequence',
  'toast.png': 'PNG card downloaded',
  'toast.svg': 'SVG card downloaded',
  'toast.exportFailed': 'Export failed: {msg}',
  'toast.copyFailed': 'Copy failed: select the text manually',
  'toast.link': 'Link copied',
  'toast.md': 'README code copied',
  'tip.noLang': 'Language not detected',
  'tip.created': 'created {date}',
  'md.alt': 'DevDNA of @{user}',
  'theme.nebula': 'Nebula',
  'theme.paper': 'Paper',
  'theme.terminal': 'Terminal',
  'theme.sunset': 'Sunset',
  'chart.yearTip.one': '{year}: {n} repository created',
  'chart.yearTip.other': '{year}: {n} repositories created',
  'chart.years': 'Repositories created per year',
  'chart.dayTip.one': '{date}: {n} event',
  'chart.dayTip.other': '{date}: {n} events',
  'chart.activity': 'Public activity over the last 90 days',
  'cardsvg.line': '{repos} repos · {stars} ★ · {followers} followers',
  'cardsvg.data': 'Public GitHub data · {date}',
  'trait.impact': 'Influential',
  'trait.impact.rule': '≥ 1,000 stars on original repositories',
  'trait.impact.ev': '{n} stars',
  'trait.builder': 'Builder',
  'trait.builder.rule': '≥ 30 original public repositories',
  'trait.builder.ev': '{n} original repositories',
  'trait.polyglot': 'Polyglot',
  'trait.polyglot.rule': '≥ 5 languages weighing ≥ 3% each',
  'trait.polyglot.ev': '{n} languages',
  'trait.maintainer': 'Maintainer',
  'trait.maintainer.rule': '≥ 2 repositories older than 3 years updated in the last 90 days',
  'trait.maintainer.ev': '{n} repositories',
  'trait.collaborator': 'Collaborator',
  'trait.collaborator.rule': "≥ 30% of recent activity on other people's repositories",
  'trait.collaborator.ev': '{pct}% of {n} events',
  'trait.active': 'Very active',
  'trait.active.rule': '≥ 50 public events in 90 days',
  'trait.active.ev': '{n} events',
  'trait.explorer': 'Explorer',
  'trait.explorer.rule': '≥ 40% forks among repositories',
  'trait.explorer.ev': '{pct}% forks',
  'trait.veteran': 'Veteran',
  'trait.veteran.rule': 'Account created ≥ 10 years ago',
  'trait.veteran.ev': '{n} years on GitHub',
  'trait.rising': 'Work in progress',
  'trait.rising.rule': 'No profile criterion reached yet',
  'trait.rising.ev': 'Every repository counts',
  'note.languages':
    "Languages: primary language of each original repository, weighted by repository size (the API's “size” field).",
  'note.activity':
    'Activity: public events from the last 90 days, capped at 300 by GitHub. Private contributions are not visible.',
  'note.truncated': 'Only the {n} most recently updated repositories were analysed (out of {total}).',
  'note.genes': 'The helix shows the {n} most recent original repositories.',
};

type Key = keyof typeof en;

const fr: Record<Key, string> = {
  'meta.title': "DevDNA — le code génétique d'un développeur GitHub",
  'meta.description':
    'Entre un pseudo GitHub : DevDNA transforme dépôts, langages et activité publique en une identité visuelle unique, une double hélice et des cartes à partager en PNG ou SVG.',
  skip: 'Aller au contenu',
  'brand.label': 'DevDNA, accueil',
  'nav.label': 'Liens',
  'theme.label': 'Basculer thème clair ou sombre',
  'theme.title': 'Thème clair / sombre',
  'lang.label': 'Switch to English',
  'lang.title': 'English',
  'nav.source': 'Code source ↗',
  'hero.kicker': 'Séquençage GitHub',
  'hero.title': "Le code génétique<br />d'un développeur.",
  'hero.lede':
    "Chaque dépôt devient un gène, chaque langage une couleur. DevDNA lit l'activité publique d'un compte GitHub et en tire une identité visuelle unique, sans jamais inventer un chiffre.",
  'search.label': 'Pseudo GitHub',
  'search.placeholder': 'pseudo GitHub',
  'search.submit': 'Séquencer',
  'examples.label': 'Exemples',
  'profile.label': 'Profil',
  'helix.label': 'Double hélice : un barreau par dépôt original',
  'helix.caption':
    'Un barreau = un dépôt original, du plus ancien (haut) au plus récent. Couleur : langage. Épaisseur : étoiles. Halo : mis à jour ces 90 derniers jours.',
  'arch.kicker': 'Profil dominant',
  'traits.why': 'Pourquoi ce profil ?',
  'card.stats': 'Chiffres clés',
  'card.languages': 'Langages',
  'card.years': 'Dépôts créés par année',
  'card.activity': 'Activité publique',
  'card.activitySub': '90 derniers jours',
  'card.top': 'Dépôts les plus étoilés',
  'card.recent': 'Récemment actifs',
  'card.topics': 'Thèmes récurrents',
  'card.topicsSub': 'topics des dépôts',
  'studio.title': 'Ta carte ADN',
  'studio.themes': 'Thème de la carte',
  'studio.format': 'Format',
  'studio.social': 'Réseaux 1200×630',
  'studio.readme': 'README 840×280',
  'studio.png': 'Télécharger en PNG',
  'studio.svg': 'Télécharger en SVG',
  'studio.link': 'Copier le lien',
  'studio.md': 'Copier le code README',
  'studio.hint':
    'Pour ton profil GitHub : télécharge la carte au format README (SVG), dépose-la dans ton dépôt <code>pseudo/pseudo</code>, puis colle le code copié dans ton README.',
  'notes.title': 'Sources et limites',
  footer:
    'DevDNA est open source (MIT) · Données : API publique GitHub, interrogée depuis ton navigateur, mise en cache une heure ·',
  'status.loading': 'Séquençage de <b>@{user}</b>…',
  'status.step': 'Séquençage de <b>@{user}</b> · {step}…',
  'step.profile': 'profil',
  'step.repos': 'dépôts publics',
  'step.events': 'activité publique récente',
  'status.failed': 'Impossible de séquencer @{user}.',
  'status.retry': ' Réessaie à {time}. Les profils déjà consultés restent disponibles grâce au cache.',
  'status.example': 'Exemple : torvalds, @gaearon ou https://github.com/antfu.',
  'error.invalid': 'Nom d’utilisateur GitHub invalide.',
  'error.network': 'Connexion à GitHub impossible. Vérifie ta connexion.',
  'error.rate-limit': 'Limite de l’API GitHub atteinte (60 requêtes par heure sans compte).',
  'error.not-found': 'Ce compte GitHub n’existe pas.',
  'error.unknown': 'Erreur GitHub inattendue ({status}).',
  'avatar.alt': 'Avatar de {name}',
  'meta.since': 'sur GitHub depuis {date}',
  'traits.count.one': '({n} trait)',
  'traits.count.other': '({n} traits)',
  'traits.measured': 'mesuré',
  'traits.none': 'Aucun trait atteint : les seuils sont volontairement exigeants.',
  'stat.originals': 'dépôts originaux',
  'stat.stars': 'étoiles reçues',
  'stat.followers': 'abonnés',
  'stat.forksReceived': 'forks reçus',
  'stat.forks': 'forks réalisés',
  'stat.onGitHub': 'sur GitHub',
  'years.one': '{n} an',
  'years.other': '{n} ans',
  'lang.repos.one': '{n} dépôt',
  'lang.repos.other': '{n} dépôts',
  'lang.none': 'Aucun langage détecté sur les dépôts originaux.',
  'activity.sum': '{events} sur {days}.',
  'events.one': '{n} événement',
  'events.other': '{n} événements',
  'days.one': '{n} jour actif',
  'days.other': '{n} jours actifs',
  'activity.none': 'Aucune activité publique ces 90 derniers jours.',
  'repos.none': 'Aucun dépôt original public.',
  'recent.none': 'Aucun dépôt récent.',
  'topics.none': 'Aucun topic renseigné sur les dépôts.',
  'notes.fetched': 'Données récupérées le {date}.',
  'helix.empty': 'Aucun dépôt original à séquencer',
  'toast.png': 'Carte PNG téléchargée',
  'toast.svg': 'Carte SVG téléchargée',
  'toast.exportFailed': 'Export impossible : {msg}',
  'toast.copyFailed': 'Copie impossible : sélectionne le texte manuellement',
  'toast.link': 'Lien copié',
  'toast.md': 'Code README copié',
  'tip.noLang': 'Langage non détecté',
  'tip.created': 'créé le {date}',
  'md.alt': 'DevDNA de @{user}',
  'theme.nebula': 'Nébuleuse',
  'theme.paper': 'Papier',
  'theme.terminal': 'Terminal',
  'theme.sunset': 'Crépuscule',
  'chart.yearTip.one': '{year} : {n} dépôt créé',
  'chart.yearTip.other': '{year} : {n} dépôts créés',
  'chart.years': 'Dépôts créés par année',
  'chart.dayTip.one': '{date} : {n} événement',
  'chart.dayTip.other': '{date} : {n} événements',
  'chart.activity': 'Activité publique des 90 derniers jours',
  'cardsvg.line': '{repos} dépôts · {stars} ★ · {followers} abonnés',
  'cardsvg.data': 'Données GitHub publiques · {date}',
  'trait.impact': 'Rayonnant',
  'trait.impact.rule': '≥ 1 000 étoiles sur ses dépôts originaux',
  'trait.impact.ev': '{n} étoiles',
  'trait.builder': 'Bâtisseur',
  'trait.builder.rule': '≥ 30 dépôts originaux publics',
  'trait.builder.ev': '{n} dépôts originaux',
  'trait.polyglot': 'Polyglotte',
  'trait.polyglot.rule': '≥ 5 langages pesant chacun ≥ 3 %',
  'trait.polyglot.ev': '{n} langages',
  'trait.maintainer': 'Mainteneur',
  'trait.maintainer.rule': '≥ 2 dépôts de plus de 3 ans mis à jour ces 90 derniers jours',
  'trait.maintainer.ev': '{n} dépôts',
  'trait.collaborator': 'Collaborateur',
  'trait.collaborator.rule': '≥ 30 % de l’activité récente sur les dépôts d’autres personnes',
  'trait.collaborator.ev': '{pct} % de {n} événements',
  'trait.active': 'Très actif',
  'trait.active.rule': '≥ 50 événements publics sur 90 jours',
  'trait.active.ev': '{n} événements',
  'trait.explorer': 'Explorateur',
  'trait.explorer.rule': '≥ 40 % de forks parmi ses dépôts',
  'trait.explorer.ev': '{pct} % de forks',
  'trait.veteran': 'Vétéran',
  'trait.veteran.rule': 'Compte créé il y a ≥ 10 ans',
  'trait.veteran.ev': '{n} ans sur GitHub',
  'trait.rising': 'En construction',
  'trait.rising.rule': 'Aucun critère de profil atteint pour l’instant',
  'trait.rising.ev': 'Chaque dépôt compte',
  'note.languages':
    'Langages : langage principal de chaque dépôt original, pondéré par la taille du dépôt (champ « size » de l’API).',
  'note.activity':
    'Activité : événements publics des 90 derniers jours, plafonnés à 300 par GitHub. Les contributions privées ne sont pas visibles.',
  'note.truncated': 'Seuls les {n} dépôts mis à jour le plus récemment ont été analysés (sur {total}).',
  'note.genes': 'L’hélice montre les {n} dépôts originaux les plus récents.',
};

export const DICTS: Readonly<Record<Lang, Record<Key, string>>> = { en, fr };
export type I18nKey = Key;

let current: Lang = 'en';

export function getLang(): Lang {
  return current;
}

export function locale(): string {
  return current === 'fr' ? 'fr-FR' : 'en-US';
}

/** Reads ?lang=, then the saved choice; English otherwise. */
export function detectLang(search = typeof location === 'undefined' ? '' : location.search): Lang {
  const q = new URLSearchParams(search).get('lang');
  if (q === 'en' || q === 'fr') return q;
  try {
    const saved = typeof localStorage === 'undefined' ? null : localStorage.getItem('evo:lang');
    if (saved === 'en' || saved === 'fr') return saved;
  } catch {
    /* storage disabled */
  }
  return 'en';
}

export function setLang(lang: Lang, persist = true): void {
  current = lang;
  if (persist) {
    try {
      localStorage.setItem('evo:lang', lang);
    } catch {
      /* preference not persisted */
    }
  }
  if (typeof document !== 'undefined') document.documentElement.lang = lang;
}

export function t(key: Key, vars: Record<string, string | number> = {}): string {
  const s = DICTS[current][key] ?? DICTS.en[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? `{${k}}`));
}

/**
 * Translates static markup: data-i18n="key" sets textContent, data-i18n-html="key" sets trusted innerHTML
 * (dictionary strings only), data-i18n-attr="placeholder:key;aria-label:key" sets attributes.
 */
export function applyStatic(root: ParentNode = document): void {
  root.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n as Key);
  });
  root.querySelectorAll<HTMLElement>('[data-i18n-html]').forEach((el) => {
    el.innerHTML = t(el.dataset.i18nHtml as Key);
  });
  root.querySelectorAll<HTMLElement>('[data-i18n-attr]').forEach((el) => {
    for (const pair of (el.dataset.i18nAttr ?? '').split(';')) {
      const [attr, key] = pair.split(':');
      if (attr && key) el.setAttribute(attr.trim(), t(key.trim() as Key));
    }
  });
}

/** Plural helper: picks `${base}.one` or `${base}.other` (French treats 0 and 1 as singular). */
export function tn(base: string, n: number, vars: Record<string, string | number> = {}): string {
  const one = current === 'fr' ? n <= 1 : n === 1;
  return t(`${base}.${one ? 'one' : 'other'}` as Key, { n: fmtNum(n), ...vars });
}

export function fmtNum(n: number): string {
  return n.toLocaleString(locale());
}

export function fmtDate(d: Date | string, long = true): string {
  return new Date(d).toLocaleDateString(locale(), long ? { day: 'numeric', month: 'long', year: 'numeric' } : undefined);
}
