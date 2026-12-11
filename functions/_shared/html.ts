export type EditorialPage = "home" | "catalog" | "article" | "photo";

type PublicPageOptions = {
  title: string;
  description: string;
  page: EditorialPage;
  body: string;
  status?: number;
};

const navigation = [
  { page: "catalog", href: "/catalog", label: "目录" },
  { page: "article", href: "/read", label: "读文章" },
  { page: "photo", href: "/viewer", label: "看照片" },
];

export function escapeHtml(value: unknown) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function escapeAttr(value: unknown) {
  return escapeHtml(value);
}

export function formatDate(value: string, withTime = false) {
  if (!value) return "";
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "";
  return new Intl.DateTimeFormat("zh-CN", {
    dateStyle: "medium",
    timeStyle: withTime ? "short" : undefined,
    timeZone: "Asia/Shanghai",
  }).format(date);
}

export function renderEditorialHeader(page: EditorialPage) {
  const links = navigation.map(({ page: destination, href, label }) =>
    `<a href="${href}" data-page-link="${destination}"${destination === page ? ' aria-current="page"' : ""}>${label}</a>`
  ).join("");
  return `<header class="top"><div class="top-inner"><a class="brand" href="/" aria-label="Website Turns Away 首页"${page === "home" ? ' aria-current="page"' : ""}>
<svg class="mark" viewBox="0 0 48 48" aria-hidden="true"><path fill="#fff" d="M4 8h27L20 19H4zm16 12h13L14 40H1z"/><path fill="#d7f542" d="M34 8h10v22L33 41V19H23z"/></svg><span class="name">Website Turns <em>Away</em></span></a>
<nav aria-label="网站主导航">${links}</nav><button type="button" class="theme-switch" aria-label="切换为日间模式" hidden>
<svg class="sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg>
<svg class="moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.4 14.2A8.6 8.6 0 0 1 9.8 3.6a8.6 8.6 0 1 0 10.6 10.6Z"/></svg>
<span>日间</span></button></div></header>`;
}

export function htmlPage({ title, description, page, body, status = 200 }: PublicPageOptions) {
  const documentTitle = title === "Website Turns Away" ? title : `${title} — Website Turns Away`;
  return new Response(`<!doctype html>
<html lang="zh-CN" data-theme="dark" data-editorial>
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="color-scheme" content="dark light">
    <meta name="description" content="${escapeAttr(description)}">
    <meta name="referrer" content="strict-origin-when-cross-origin">
    <meta name="theme-color" content="#202a38">
    <link rel="icon" href="/favicon.ico">
    <title>${escapeHtml(documentTitle)}</title>
    <script src="/assets/editorial.js"></script>
    <link rel="stylesheet" href="/assets/site.css">
    <link rel="stylesheet" href="/assets/editorial.css">
    <script src="/assets/site-ui.js" defer></script>
  </head>
  <body data-page="${page}">
    <a class="skip-link" href="#main-content">跳到正文</a>
    ${renderEditorialHeader(page)}
    <main id="main-content" tabindex="-1">${body}</main>
  </body>
</html>`, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Content-Security-Policy": "default-src 'self'; script-src 'self' https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://*.tile.openstreetmap.org; connect-src 'self' https://*.tile.openstreetmap.org https://cloudflareinsights.com; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; upgrade-insecure-requests",
      "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
    },
  });
}

export function canonicalRedirect(request: Request) {
  const url = new URL(request.url);
  if (url.pathname !== "/" && url.pathname.endsWith("/")) {
    url.pathname = url.pathname.replace(/\/+$/, "");
    return Response.redirect(url, 308);
  }
  return undefined;
}

export function contentRedirect(request: Request, path: string) {
  return new Response(null, {
    status: 302,
    headers: { Location: new URL(path, request.url).href, "Cache-Control": "no-store" },
  });
}

export function metaRows(rows: Array<[string, unknown]>) {
  return `<dl class="meta-list">${rows
    .filter(([, value]) => value !== undefined && value !== null && String(value) !== "")
    .map(([label, value]) => `<div class="meta-row"><dt class="meta-label">${escapeHtml(label)}</dt><dd class="meta-value">${escapeHtml(value)}</dd></div>`)
    .join("")}</dl>`;
}
