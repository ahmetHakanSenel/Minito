#!/usr/bin/env node
/**
 * Builds the website: plain HTML and one stylesheet, no script, no cookie, nothing loaded from
 * another domain. A privacy policy served by a page that tracks its reader would be a poor start.
 *
 *   node scripts/build-site.mjs            draft: missing details are marked, search engines kept out
 *   node scripts/build-site.mjs --release  refuses to build while any required detail is missing
 *
 * The refusal is the point. A privacy policy without a controller or a contact address is not one,
 * and a placeholder that slips through looks exactly like a finished page.
 */

import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const isRelease = process.argv.includes('--release');
const out = join(root, 'site/dist');

const read = (path) => readFileSync(join(root, path), 'utf8').replace(/\r\n/g, '\n');
const config = JSON.parse(read('site/config.json'));
const pages = JSON.parse(read('src/lib/site/pages.json'));
const LANGUAGES = Object.keys(pages);

const TEXT = {
  tr: {
    nav: {
      privacy: 'Gizlilik',
      terms: 'Koşullar',
      deleteAccount: 'Hesap silme',
      support: 'Destek',
    },
    otherLanguage: 'English',
    skip: 'İçeriğe geç',
    footer:
      'Minito bir üretkenlik aracıdır. Tıbbi cihaz değildir; hiçbir hastalığa tanı koymaz, tedavi etmez, önlemez. Sağlığınla ilgili kararlar için bir uzmana danış.',
    draft: 'Taslak: sarı alanlar doldurulmadan ve hukukçu bakmadan yayınlanmaz.',
    notFound: ['Bu sayfa yok', 'Adres değişmiş olabilir.', 'Ana sayfaya dön'],
    cta: {
      play: 'Google Play’den indir',
      test: 'Kapalı teste katıl',
      mail: 'Teste katılmak için yaz',
    },
    mailSubject: 'Minito testi',
  },
  en: {
    nav: {
      privacy: 'Privacy',
      terms: 'Terms',
      deleteAccount: 'Delete account',
      support: 'Support',
    },
    otherLanguage: 'Türkçe',
    skip: 'Skip to content',
    footer:
      'Minito is a productivity tool. It is not a medical device and does not diagnose, treat, cure, or prevent any medical condition. Ask a healthcare professional about your health.',
    draft:
      'Draft: not to be published until the yellow fields are filled in and a lawyer has read it.',
    notFound: ['No such page', 'The address may have changed.', 'Back to the start'],
    cta: {
      play: 'Get it on Google Play',
      test: 'Join the closed test',
      mail: 'Write to join the test',
    },
    mailSubject: 'Minito test',
  },
};

const problems = [];
const escapeHtml = (value) =>
  String(value).replace(
    /[&<>"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]
  );

function checkConfig() {
  const required = {
    domain: /^[a-z0-9-]+(\.[a-z0-9-]+)+$/,
    contactEmail: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    operatorName: /\S/,
    legalUpdated: /^\d{4}-\d{2}-\d{2}$/,
  };
  for (const [key, pattern] of Object.entries(required)) {
    if (!pattern.test(config[key] ?? ''))
      problems.push(`site/config.json: "${key}" is missing or malformed`);
  }
  for (const language of LANGUAGES) {
    if (!config.transferBasis?.[language]?.trim()) {
      problems.push(`site/config.json: "transferBasis.${language}" is missing`);
    }
  }
  for (const key of ['playUrl', 'testUrl']) {
    if (config[key] && !config[key].startsWith('https://'))
      problems.push(`"${key}" must start with https://`);
  }
}

const missing = (label) => `<mark>[${label}]</mark>`;

function values(language) {
  const text = TEXT[language];
  const email = config.contactEmail
    ? `<a href="mailto:${escapeHtml(config.contactEmail)}">${escapeHtml(config.contactEmail)}</a>`
    : missing(language === 'tr' ? 'e-posta adresi' : 'e-mail address');
  const mailTo = config.contactEmail
    ? `mailto:${escapeHtml(config.contactEmail)}?subject=${encodeURIComponent(text.mailSubject)}`
    : pages[language].support;
  const [ctaUrl, ctaLabel] = config.playUrl
    ? [config.playUrl, text.cta.play]
    : config.testUrl
      ? [config.testUrl, text.cta.test]
      : [mailTo, text.cta.mail];
  const updated = config.legalUpdated
    ? new Date(`${config.legalUpdated}T00:00:00Z`).toLocaleDateString(
        language === 'tr' ? 'tr-TR' : 'en-GB',
        {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
          timeZone: 'UTC',
        }
      )
    : missing(language === 'tr' ? 'tarih' : 'date');

  return {
    email,
    updated,
    operator:
      escapeHtml(config.operatorName) ||
      missing(language === 'tr' ? 'ad soyad ya da unvan' : 'legal name'),
    transferBasis:
      escapeHtml(config.transferBasis?.[language] ?? '') ||
      missing(
        language === 'tr' ? 'aktarım dayanağı, hukukçu yazacak' : 'transfer basis, for the lawyer'
      ),
    cta: `<a class="button" href="${escapeHtml(ctaUrl)}">${ctaLabel}</a>`,
    ...Object.fromEntries(
      Object.entries(pages[language]).map(([name, path]) => [`url.${name}`, path])
    ),
  };
}

function render(template, language, where) {
  const known = values(language);
  return template.replace(/\{\{([\w.]+)\}\}/g, (whole, key) => {
    if (!(key in known)) problems.push(`${where}: unknown value ${whole}`);
    return known[key] ?? whole;
  });
}

function layout({ language, name, title, description, body }) {
  const text = TEXT[language];
  const other = LANGUAGES.find((candidate) => candidate !== language);
  const origin = config.domain ? `https://${config.domain}` : '';
  const isPage = name in pages[language];
  const nav = Object.entries(text.nav)
    .map(([page, label]) => {
      const current = page === name ? ' aria-current="page"' : '';
      return `<a href="${pages[language][page]}"${current}>${label}</a>`;
    })
    .join('\n        ');
  const alternates =
    origin && isPage
      ? [
          `<link rel="canonical" href="${origin}${pages[language][name]}">`,
          ...LANGUAGES.map(
            (l) => `<link rel="alternate" hreflang="${l}" href="${origin}${pages[l][name]}">`
          ),
          `<meta property="og:url" content="${origin}${pages[language][name]}">`,
          `<meta property="og:image" content="${origin}/icon.png">`,
        ].join('\n  ')
      : '';

  return `<!doctype html>
<html lang="${language}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <meta name="description" content="${escapeHtml(description)}">
  ${isRelease && isPage ? '' : '<meta name="robots" content="noindex">'}
  <meta name="theme-color" content="#050510">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:type" content="website">
  ${alternates}
  <link rel="icon" href="/icon.png">
  <link rel="stylesheet" href="/style.css">
</head>
<body class="page-${name}">
  <a class="skip" href="#main">${text.skip}</a>
  ${isRelease ? '' : `<p class="draft">${text.draft}</p>`}
  <header>
    <a class="brand" href="${pages[language].home}"><img src="/mark.svg" alt="" width="40" height="40">Minito</a>
    <a class="language" href="${pages[other][isPage ? name : 'home']}" hreflang="${other}" lang="${other}">${text.otherLanguage}</a>
  </header>
  <main id="main">
${body}
  </main>
  <footer>
    <nav>
        ${nav}
    </nav>
    <p>${text.footer}</p>
  </footer>
</body>
</html>
`;
}

function write(path, content) {
  const file = join(out, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
}

/** Every address on the site must lead to a file that was built. */
function checkLinks(html, where) {
  for (const [, target] of html.matchAll(/(?:href|src)="(\/[^"#]*)"/g)) {
    const file = target.endsWith('/') ? `${target}index.html` : target;
    if (!existsSync(join(out, file))) problems.push(`${where}: ${target} does not exist`);
  }
}

function fail() {
  console.error(
    `The website was not built:\n${problems.map((problem) => `  - ${problem}`).join('\n')}`
  );
  process.exit(1);
}

if (isRelease) checkConfig();
if (problems.length) fail();

rmSync(out, { recursive: true, force: true });
cpSync(join(root, 'site/static'), out, { recursive: true });

const built = [];
for (const language of LANGUAGES) {
  for (const [name, path] of Object.entries(pages[language])) {
    const source = `site/pages/${language}/${name}.html`;
    const match = read(source).match(/^<!--\n?title: (.+)\ndescription: (.+)\n-->\n([\s\S]*)$/);
    if (!match) {
      problems.push(`${source}: must start with a title and a description`);
      continue;
    }
    const [, title, description, template] = match;
    const html = layout({
      language,
      name,
      title,
      description,
      body: render(template, language, source),
    });
    write(`${path}index.html`, html);
    built.push([source, html, path]);
  }
}

const [heading, sentence, link] = TEXT.tr.notFound;
write(
  '404.html',
  layout({
    language: 'tr',
    name: '404',
    title: `${heading} · Minito`,
    description: sentence,
    body: `<article><h1>${heading}</h1><p>${sentence} <a href="/">${link}</a></p></article>`,
  })
);

// Read by the static host (Cloudflare Pages format). The policy allows nothing the pages don't use.
write(
  '_headers',
  `/*
  Content-Security-Policy: default-src 'none'; style-src 'self'; font-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(), microphone=(), geolocation=()
`
);
write(
  'robots.txt',
  isRelease
    ? `User-agent: *\nAllow: /\nSitemap: https://${config.domain}/sitemap.xml\n`
    : 'User-agent: *\nDisallow: /\n'
);
if (isRelease) {
  const urls = built
    .map(([, , path]) => `  <url><loc>https://${config.domain}${path}</loc></url>`)
    .join('\n');
  write(
    'sitemap.xml',
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
  );
}

for (const [source, html] of built) checkLinks(html, source);
if (problems.length) fail();

console.log(`${isRelease ? 'Release' : 'Draft'}: ${built.length} pages in site/dist`);
if (!isRelease) {
  checkConfig();
  if (problems.length)
    console.log(`Still needed for a release:\n${problems.map((p) => `  - ${p}`).join('\n')}`);
}
