import { url as siteUrl } from '#lib/config.ts';

/**
 * The newsletter's emails, as HTML (table layout, inline styles) plus plain text. Shared by the
 * server (sending) and the admin (live previews), so it imports nothing server-only.
 *
 * Looks like the site: Polar Night by default (Gmail and Outlook ignore colour-scheme media
 * queries and keep it), Snow Storm when the reader's mail app is in light mode. Signature logo,
 * EB Garamond titles, IBM Plex Mono labels, hairline rules, framed images with corner ticks.
 */

export type Email = { subject: string; preheader: string; html: string; text: string };

type Shell = {
  subject: string;
  preheader: string;
  crumb: string;
  content: string;
  /** Null for mail sent before (or instead of) a subscription, e.g. the confirmation. */
  unsubscribeUrl: string | null;
  /** Where /email/*.png are served. The site in real mail; the current origin in previews. */
  assetOrigin?: string;
  /** Google Fonts link; off in admin previews (CSP), mail clients that ignore it fall back. */
  webFonts?: boolean;
};

const C = {
  ground: '#13161c',
  page: '#2e3440',
  pageBorder: '#4d535e',
  ink: '#eceff4',
  muted: '#b4bac6',
  faint: '#9aa2b1',
  accent: '#a3be8c',
  strong: '#727883',
  subtle: '#535965',
  mat: '#262b35',
  versal: '#88c0d0'
};

const SERIF_TITLE = "'EB Garamond', Garamond, Georgia, serif";
const SERIF_BODY = "'Source Serif 4', Georgia, serif";
const MONO = "'IBM Plex Mono', Menlo, Consolas, monospace";

const LIGHT_CSS =
  '@media (prefers-color-scheme: light){' +
  '.em-ground{background:#e5e9f0!important}' +
  '.em-page{background:#eceff4!important;border-color:#cfd2db!important}' +
  '.em-ink{color:#2e3440!important}.em-muted{color:#4c566a!important}.em-faint{color:#5b6579!important}' +
  '.em-acc{color:#4f6f99!important}.em-strong{border-color:#afb1b9!important}' +
  '.em-subtle{border-color:#d2d5de!important}.em-tick{border-color:#afb1b9!important}' +
  '.em-mat{background:#eaedf3!important;border-color:#cfd2db!important}' +
  '.em-versal{color:#5e81ac!important;border-color:#cfd2db!important}' +
  '.sig-dark{display:none!important}.sig-light{display:block!important}}';

const FONTS =
  'https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;0,500;1,400&family=Source+Serif+4:wght@400;600&family=IBM+Plex+Mono:wght@400;500&family=Grenze+Gotisch:wght@500&family=DM+Serif+Text&display=swap';

export function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const blank = (style = '') => `<td style="font-size:0;line-height:0;${style}">&nbsp;</td>`;

/** Content inside a hairline box with the site's two corner ticks (top left, bottom right). */
function ticked(inner: string, tick: string, size = 8, margin = '0') {
  const t = (sides: string) =>
    `<td class="em-tick" style="width:${size}px;height:${size}px;${sides};font-size:0;line-height:0">&nbsp;</td>`;
  return (
    `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:${margin};border-collapse:collapse">` +
    `<tr>${t(`border-top:1px solid ${tick};border-left:1px solid ${tick}`)}${blank()}${blank(`width:${size}px`)}</tr>` +
    `<tr>${blank()}${inner}${blank()}</tr>` +
    `<tr>${blank(`height:${size}px`)}${blank()}${t(`border-bottom:1px solid ${tick};border-right:1px solid ${tick}`)}</tr>` +
    `</table>`
  );
}

function button(href: string, label: string) {
  return ticked(
    `<td class="em-strong" style="border:1px solid ${C.strong}"><a class="em-acc" href="${esc(href)}" style="display:inline-block;padding:13px 22px;font-family:${MONO};font-size:14px;letter-spacing:0.02em;color:${C.accent};text-decoration:none">› ${esc(label)}</a></td>`,
    C.accent,
    7,
    '28px 0 0'
  );
}

function kicker(text: string) {
  return `<p class="em-faint" style="margin:0 0 12px;font-family:${MONO};font-size:13px;letter-spacing:0.04em;color:${C.faint}">${esc(text)}</p>`;
}

function title(text: string, margin = '0') {
  return `<h1 class="em-ink" style="margin:${margin};font-family:${SERIF_TITLE};font-size:40px;font-weight:500;line-height:1.08;color:${C.ink}">${esc(text)}</h1>`;
}

function rule(cls: 'em-strong' | 'em-subtle', color: string, margin = '0') {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:${margin}"><tr><td class="${cls}" style="border-top:1px solid ${color};font-size:0;line-height:0;height:1px">&nbsp;</td></tr></table>`;
}

function signature(origin: string, width: number, alt: string) {
  const img = (theme: 'dark' | 'light', display: string) =>
    `<img class="sig-${theme}" src="${esc(origin)}/email/signature-${theme}.png" width="${width}" alt="${esc(alt)}" style="display:${display};width:${width}px;height:auto;border:0;outline:none">`;
  // The light copy is hidden unless the colour-scheme query swaps them; mso-hide keeps Outlook
  // (which ignores display:none on images) from showing both.
  return (
    img('dark', 'block') +
    `<!--[if !mso]><!-->${img('light', 'none').replace('style="', 'style="mso-hide:all;')}<!--<![endif]-->`
  );
}

function shell(s: Shell): string {
  const origin = s.assetOrigin ?? siteUrl;
  const footerLinks = s.unsubscribeUrl
    ? `<p class="em-faint" style="margin:0 0 10px;font-family:${MONO};font-size:12px;letter-spacing:0.04em;line-height:1.6;color:${C.faint}">you subscribed at joshuafouch.com · <a class="em-acc" href="${esc(s.unsubscribeUrl)}" style="color:${C.accent}">unsubscribe</a></p>`
    : '';

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark light">
<meta name="supported-color-schemes" content="dark light">
<title>${esc(s.subject)}</title>
${s.webFonts === false ? '' : `<link href="${FONTS}" rel="stylesheet">\n`}<style>body{margin:0;padding:0}img{-ms-interpolation-mode:bicubic}${LIGHT_CSS}</style>
</head>
<body class="em-ground" style="margin:0;padding:0;background:${C.ground}">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all">${esc(s.preheader)}&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" class="em-ground" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.ground};border-collapse:collapse">
<tr><td align="center" style="padding:28px 12px">
<table role="presentation" class="em-page" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background:${C.page};border:1px solid ${C.pageBorder};border-collapse:collapse">
<tr><td style="padding:26px 36px 18px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td valign="bottom" style="width:170px"><a href="${siteUrl}" style="text-decoration:none">${signature(origin, 170, 'Joshua Fouch')}</a></td>
<td valign="bottom" align="right" class="em-faint" style="font-family:${MONO};font-size:12px;letter-spacing:0.04em;color:${C.faint};padding-bottom:6px">${esc(s.crumb)}</td>
</tr></table>
</td></tr>
<tr><td style="padding:0 36px">${rule('em-strong', C.strong)}</td></tr>
<tr><td class="em-muted" style="padding:30px 36px 6px;font-family:${SERIF_BODY};font-size:18px;line-height:1.7;color:${C.muted}">
${s.content}
</td></tr>
<tr><td style="padding:34px 36px 30px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td class="em-strong" style="border-top:1px solid ${C.strong};padding-top:18px">
${footerLinks}<p class="em-muted" style="margin:0;font-family:${SERIF_TITLE};font-size:16px;line-height:1.5;color:${C.muted}">© ${new Date().getFullYear()} Joshua Fouch<br><em>Omnia ad Jesum per Mariam!</em></p>
</td></tr></table>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>
`;
}

function textFooter(unsubscribeUrl: string | null) {
  return (
    '\n\n--\n' +
    (unsubscribeUrl ? `Unsubscribe: ${unsubscribeUrl}\n` : '') +
    `© ${new Date().getFullYear()} Joshua Fouch · Omnia ad Jesum per Mariam!\n`
  );
}

type Common = { unsubscribeUrl: string | null; assetOrigin?: string; webFonts?: boolean };

/**
 * "Joshua has a new blog post": the post's title and short description, nothing of the body.
 * `note`, when it has text, is a personal note written for this email: it
 * takes the place of the post's description under the title and in the inbox preview. Blank lines
 * split it into paragraphs.
 */
export function postEmail(
  post: {
    title: string;
    description: string;
    image?: string | null;
    slug: string;
    note?: string | null;
  },
  common: Common
): Email {
  const link = `${siteUrl}/${encodeURIComponent(post.slug)}`;
  const subject = post.title.trim() || 'A new post';
  const lead = post.note?.trim() || post.description.trim();
  const paragraphs = lead
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
  const preheader = paragraphs.join(' ').replace(/\s+/g, ' ');
  const cover = post.image?.trim()
    ? ticked(
        `<td class="em-mat" style="background:${C.mat};border:1px solid ${C.pageBorder};padding:8px"><a href="${esc(link)}"><img src="${esc(post.image.trim())}" width="508" alt="" style="display:block;width:100%;max-width:508px;height:auto;border:0"></a></td>`,
        C.strong,
        8,
        '28px 0 0'
      )
    : '';

  const content =
    kicker('joshua has a new blog post') +
    title(subject) +
    paragraphs
      .map(
        (paragraph) =>
          `<p class="em-muted" style="margin:12px 0 0;font-family:${SERIF_TITLE};font-size:21px;line-height:1.45;color:${C.muted}">${esc(paragraph).replace(/\n/g, '<br>')}</p>`
      )
      .join('') +
    cover +
    button(link, 'read the post');

  return {
    subject,
    preheader,
    html: shell({ ...common, subject, preheader, crumb: 'new on the blog', content }),
    text:
      `Joshua has a new blog post\n\n${subject}\n` +
      (paragraphs.length ? `${paragraphs.join('\n\n')}\n` : '') +
      `\nRead the post: ${link}` +
      textFooter(common.unsubscribeUrl)
  };
}

const BODY_STYLES: Record<string, string> = {
  p: 'margin:0 0 16px',
  h1: `margin:30px 0 10px;font-family:'DM Serif Text',Georgia,serif;font-size:30px;font-weight:400;line-height:1.2;color:${C.ink}`,
  h2: `margin:30px 0 8px;clear:both;font-family:'DM Serif Text',Georgia,serif;font-size:26px;font-weight:400;line-height:1.25;color:${C.ink}`,
  h3: `margin:24px 0 8px;clear:both;font-family:'DM Serif Text',Georgia,serif;font-size:21px;font-weight:400;color:${C.ink}`,
  h4: `margin:20px 0 6px;font-family:'DM Serif Text',Georgia,serif;font-size:18px;font-weight:400;color:${C.ink}`,
  a: `color:${C.accent}`,
  strong: `color:${C.ink}`,
  ul: 'margin:0 0 16px;padding-left:22px',
  ol: 'margin:0 0 16px;padding-left:22px',
  li: 'margin:0 0 6px',
  blockquote: `margin:0 0 20px;padding:2px 0 2px 18px;border-left:2px solid ${C.subtle};font-style:italic`,
  img: `display:block;width:100%;max-width:508px;height:auto;border:0;padding:8px;background:${C.mat};border:1px solid ${C.pageBorder}`,
  code: `font-family:${MONO};font-size:15px;color:#88c0d0`,
  pre: `margin:0 0 16px;padding:14px;overflow:auto;background:${C.mat};border:1px solid ${C.pageBorder};font-size:14px;line-height:1.5`,
  hr: `border:0;border-top:1px solid ${C.subtle};margin:28px 0`
};

const BODY_CLASSES: Record<string, string> = {
  h1: 'em-ink',
  h2: 'em-ink',
  h3: 'em-ink',
  h4: 'em-ink',
  a: 'em-acc',
  strong: 'em-ink',
  blockquote: 'em-subtle',
  img: 'em-mat',
  pre: 'em-mat',
  hr: 'em-subtle'
};

/**
 * Sanitized markdown HTML (from #lib/server/markdown.ts or #lib/markdown.ts) → inline-styled email
 * HTML. The sanitizers strip style and class (except code's language-*), so adding them is safe.
 * The first paragraph that opens with a letter gets the site's versal.
 */
export function styleBody(html: string): string {
  let styled = html.replace(
    /<(p|h[1-4]|a|strong|ul|ol|li|blockquote|img|code|pre|hr)(\s[^>]*)?>/g,
    (_match, tag: string, attrs = '') => {
      const raw = String(attrs);
      const selfClosing = /\/\s*$/.test(raw);
      const cleaned = raw.replace(/\/\s*$/, '').replace(/\s(?:class|style)="[^"]*"/g, '');
      const cls = BODY_CLASSES[tag] ? ` class="${BODY_CLASSES[tag]}"` : '';
      return `<${tag}${cleaned}${cls} style="${BODY_STYLES[tag]}"${selfClosing ? ' /' : ''}>`;
    }
  );

  styled = styled.replace(/<p([^>]*)>(\p{L})/u, (_match, attrs: string, letter: string) => {
    const versal =
      `<table role="presentation" align="left" cellpadding="0" cellspacing="0" border="0" style="margin:6px 16px 0 0"><tr>` +
      `<td class="em-versal" align="center" valign="middle" style="width:62px;height:62px;border:1px solid ${C.pageBorder};font-family:'Grenze Gotisch','DM Serif Text',Georgia,serif;font-size:52px;line-height:1;color:${C.versal}">${letter}</td>` +
      `</tr></table>`;
    // The letter moves into the versal box; the paragraph continues from the second letter.
    return `${versal}<p${attrs}>`;
  });

  return styled;
}

/** A custom letter written in the admin. bodyHtml must already be sanitized markdown HTML. */
export function issueEmail(
  issue: { subject: string; preheader: string; bodyHtml: string; bodyMarkdown: string; date: Date },
  common: Common
): Email {
  const subject = issue.subject.trim() || 'A letter';
  const preheader = issue.preheader.trim();
  const when = issue.date
    .toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
      timeZone: 'UTC'
    })
    .toLowerCase();
  const origin = common.assetOrigin ?? siteUrl;

  const content =
    kicker(`a letter from joshua · ${when}`) +
    title(subject) +
    rule('em-strong', C.strong, '22px 0 28px') +
    styleBody(issue.bodyHtml) +
    `<div style="clear:both;margin-top:18px">${signature(origin, 120, 'Joshua')}</div>`;

  return {
    subject,
    preheader,
    html: shell({ ...common, subject, preheader, crumb: 'a letter', content }),
    text:
      `A letter from Joshua · ${when}\n\n${subject}\n\n${issue.bodyMarkdown.trim()}\n\n— Joshua` +
      textFooter(common.unsubscribeUrl)
  };
}

export function confirmEmail(confirmUrl: string, common: Omit<Common, 'unsubscribeUrl'>): Email {
  const subject = 'Confirm your subscription';
  const preheader = "One click and you're on the list.";
  const content =
    title(subject, '0 0 16px') +
    `<p style="margin:0">Confirm to get new posts from Joshua's website via email.</p>` +
    button(confirmUrl, 'confirm subscription') +
    `<p class="em-faint" style="margin:24px 0 0;font-size:14px;line-height:1.55;color:${C.faint}">Didn't sign up? Ignore this email.</p>`;

  return {
    subject,
    preheader,
    html: shell({
      ...common,
      unsubscribeUrl: null,
      subject,
      preheader,
      crumb: 'newsletter',
      content
    }),
    text: `Confirm your subscription\n\nConfirm to get new posts from Joshua's website via email:\n${confirmUrl}\n\nDidn't sign up? Ignore this email.${textFooter(null)}`
  };
}

export function welcomeEmail(common: Common): Email {
  const subject = 'Welcome, friend';
  const preheader = "You'll get an email when there's a new post.";
  const content =
    title(subject, '0 0 16px') +
    `<p style="margin:0">You'll get an email when Josh posts something new. (Don't worry, he doesn't spam.)</p>` +
    button(`${siteUrl}/blog`, 'read the blog');

  return {
    subject,
    preheader,
    html: shell({ ...common, subject, preheader, crumb: 'newsletter', content }),
    text: `Welcome, friend\n\nYou'll get an email when Josh posts something new. (Don't worry, he doesn't spam.)\n\nRead the blog: ${siteUrl}/blog${textFooter(common.unsubscribeUrl)}`
  };
}

export const confirmUrlFor = (token: string) => `${siteUrl}/newsletter/confirm/${token}`;
export const unsubscribeUrlFor = (token: string) => `${siteUrl}/newsletter/unsubscribe/${token}`;
