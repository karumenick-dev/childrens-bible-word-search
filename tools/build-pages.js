// Writes puzzles/*/index.html, puzzles/index.html, sitemap.xml and robots.txt.
// Run `npm run build` after changing db.json or tools/content.js, then commit the result.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { buildPuzzleGrid } from '../gridGenerator.js';
import content from './content.js';

const SITE = 'https://kidsbiblewordsearch.com';
const root = new URL('../', import.meta.url);
const { puzzles } = JSON.parse(readFileSync(new URL('db.json', root)));
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const write = (path, text) => {
  const url = new URL(path, root);
  mkdirSync(new URL('./', url), { recursive: true });
  writeFileSync(url, text);
};

function page({ path, title, description, crumbs, body }) {
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + p }))
  };
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <link rel="canonical" href="${SITE}${path}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${SITE}${path}">
  <meta property="og:image" content="${SITE}/preview.png">
  <link rel="icon" href="/favicon.ico" sizes="48x48">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/pages.css">
  <script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body>
  <nav class="crumbs">${crumbs.map(([n, p], i) => i < crumbs.length - 1 ? `<a href="${p}">${esc(n)}</a> › ` : esc(n)).join('')}</nav>
  <main>
${body}
  </main>
</body>
</html>
`;
}

const link = (i) => `/puzzles/${content[i][0]}/`;

puzzles.forEach((p, i) => {
  const [slug, name, passage, intro, question, clues] = content[i];
  if (clues.length !== p.words.length) throw new Error(`Puzzle ${p.id}: ${clues.length} clues for ${p.words.length} words`);
  // Same seed and size as the book, so the printed grid matches the online one
  const { grid } = buildPuzzleGrid(p.id, p.words, 12, null, p.forwardOnly ?? []);
  const prev = i > 0 ? `<a href="${link(i - 1)}">← ${esc(content[i - 1][1])}</a>` : '<span></span>';
  const next = i < puzzles.length - 1 ? `<a href="${link(i + 1)}">${esc(content[i + 1][1])} →</a>` : '<span></span>';
  write(`puzzles/${slug}/index.html`, page({
    path: link(i),
    title: `${name} Word Search for Kids (Free Printable)`,
    description: `Free ${name} Bible word search for kids. Play online or print it, with ${p.words.length} words, simple clues and a talking point from ${passage}.`,
    crumbs: [['Home', '/'], ['All puzzles', '/puzzles/'], [name, link(i)]],
    body: `    <h1>${esc(name)} Word Search</h1>
    <p>${esc(intro)} <span class="ref">Read: ${esc(passage)}</span></p>
    <p class="actions"><a class="button" href="/?puzzle=${p.id}">Play online</a> <button class="button" type="button" onclick="print()">Print puzzle</button></p>
    <table class="grid" aria-label="${esc(name)} word search grid">
${grid.map((r) => `      <tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('\n')}
    </table>
    <h2>Words to find</h2>
    <ul class="words">
${p.words.map((w, j) => `      <li><strong>${esc(w)}</strong><span class="clue">${esc(clues[j])}</span></li>`).join('\n')}
    </ul>
    <h2>Talk about it</h2>
    <p>${esc(question)}</p>
    <nav class="pager">${prev}${next}</nav>`
  }));
});

const sections = [...new Set(puzzles.map((p) => p.category))].map((cat) => `    <h2>${cat}</h2>
    <ul class="index">
${puzzles.map((p, i) => p.category === cat ? `      <li><a href="${link(i)}">${esc(content[i][1])} word search</a></li>` : '').filter(Boolean).join('\n')}
    </ul>`).join('\n');

write('puzzles/index.html', page({
  path: '/puzzles/',
  title: 'Printable Bible Word Searches for Kids – 25 Free Puzzles',
  description: '25 free printable Bible word searches for kids from the Old and New Testaments. Good for Sunday school and home. Print them or play online.',
  crumbs: [['Home', '/'], ['All puzzles', '/puzzles/']],
  body: `    <h1>Printable Bible Word Searches for Kids</h1>
    <p>Choose a story, then print it or play it online. Every puzzle is free.</p>
${sections}`
}));

const urls = ['/', '/puzzles/', ...puzzles.map((_, i) => link(i))];
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${SITE}${u}</loc></url>`).join('\n')}
</urlset>
`);
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`Built ${puzzles.length} puzzle pages`);
