// GitHub Linguist colours by language name (subset), with a stable fallback for unknown languages.
const COLORS: Readonly<Record<string, string>> = {
  TypeScript: '#3178c6',
  JavaScript: '#f1e05a',
  Python: '#3572a5',
  Go: '#00add8',
  Rust: '#dea584',
  Java: '#b07219',
  Kotlin: '#a97bff',
  Scala: '#c22d40',
  C: '#555555',
  'C++': '#f34b7d',
  'C#': '#178600',
  'F#': '#b845fc',
  Ruby: '#701516',
  PHP: '#4f5d95',
  Swift: '#f05138',
  'Objective-C': '#438eff',
  Dart: '#00b4ab',
  Lua: '#000080',
  Zig: '#ec915c',
  Elixir: '#6e4a7e',
  Erlang: '#b83998',
  Haskell: '#5e5086',
  OCaml: '#ef7a08',
  Clojure: '#db5855',
  R: '#198ce7',
  Julia: '#a270ba',
  Vue: '#41b883',
  Svelte: '#ff3e00',
  Astro: '#ff5a03',
  HTML: '#e34c26',
  CSS: '#563d7c',
  SCSS: '#c6538c',
  Shell: '#89e051',
  PowerShell: '#012456',
  Dockerfile: '#384d54',
  Makefile: '#427819',
  'Jupyter Notebook': '#da5b0b',
  TeX: '#3d6117',
  Vim: '#199f4b',
  'Vim Script': '#199f4b',
  'Emacs Lisp': '#c065db',
  Perl: '#0298c3',
  Nix: '#7e7eff',
  Solidity: '#aa6746',
  GLSL: '#5686a5',
  MDX: '#fcb32c',
  Markdown: '#083fa1',
  Assembly: '#6e4c13',
  CoffeeScript: '#244776',
  Elm: '#60b5cc',
  Crystal: '#000100',
  Nim: '#ffc200',
  V: '#4f87c4',
  Groovy: '#4298b8',
  HCL: '#844fba',
  Starlark: '#76d275',
};

export function languageColor(name: string | null): string {
  if (!name) return '#8b949e';
  const known = COLORS[name];
  if (known) return known;
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return `hsl(${h % 360} 62% 58%)`;
}

/** Perceived luminance (0..1) of a #rrggbb colour; hsl() fallbacks count as mid-bright. */
export function luminance(color: string): number {
  if (!color.startsWith('#')) return 0.55;
  const n = Number.parseInt(color.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}
