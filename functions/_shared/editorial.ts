import type { FolderRecord, PublicArticleRecord, PublicPhotoRecord } from "./content";
import { escapeAttr, escapeHtml, formatDate, metaRows } from "./html";
import { markdownWithOutline } from "./markdown";

export { renderEditorialHeader } from "./html";

type Folder = Pick<FolderRecord, "slug" | "label" | "description">;
type Article = Pick<PublicArticleRecord, "folder" | "slug" | "title" | "subtitle" | "summary" | "coverImage" | "publishedAt">;
type Photo = Pick<PublicPhotoRecord, "folder" | "id" | "title" | "description" | "alt" | "imageUrl" | "thumbUrl" | "capturedAt" | "location" | "camera">;
type ArticleLink = Pick<Article, "folder" | "slug" | "title"> & { subtitle?: string };
type PhotoLink = Pick<Photo, "folder" | "id" | "title">;
type CatalogSection = "articles" | "images";

export const editorialCoverHref = "/viewer/editorial-cover";
const editorialCoverSrc = "/assets/media/editorial-cover.jpg";
const placeholderSrc = "/assets/media/photo-placeholder.svg";

export function articleHref({ folder, slug }: Pick<Article, "folder" | "slug">) {
  return `/articles/${encodeURIComponent(folder)}/${encodeURIComponent(slug)}`;
}

export function photoHref({ folder, id }: Pick<Photo, "folder" | "id">) {
  return `/images/${encodeURIComponent(folder)}/${encodeURIComponent(id)}`;
}

export function articleCoverHref(article: ArticleLink) {
  return `/viewer/cover/${encodeURIComponent(article.folder)}/${encodeURIComponent(article.slug)}`;
}

function folderHref(section: CatalogSection, slug: string) {
  return `/${section}/${encodeURIComponent(slug)}`;
}

function coverUrl(value: string) {
  const url = value.trim();
  if (/[\u0000-\u0020\u007f\\]/u.test(url)) return "";
  return /^\/(?!\/)|^https?:\/\//iu.test(url) ? url : "";
}

function groupLabel(folder: string, folders: readonly Folder[]) {
  return folders.find(({ slug }) => slug === folder)?.label || folder;
}

function chapterNumber(article: ArticleLink) {
  const title = article.title.trim();
  return /^第[〇零一二三四五六七八九十百千万两\d]+[章节篇卷部]$/u.test(title) ? title : "";
}

export function articleDisplayTitle(article: ArticleLink) {
  if (chapterNumber(article) && article.subtitle?.trim()) return article.subtitle.trim();
  return article.title || article.subtitle || article.slug;
}

function articleSeries(article: ArticleLink, folders: readonly Folder[]) {
  const group = groupLabel(article.folder, folders);
  const chapter = chapterNumber(article);
  return chapter ? `${group} / ${chapter}` : group;
}

function showFeatureTitle(title: string) {
  const conjunction = title.includes("、") ? title.indexOf("与") : -1;
  const punctuation = title.search(/[、，：]/u);
  const divider = conjunction > 0 ? conjunction : punctuation + 1;
  if (divider < 3 || title.length - divider < 3) return escapeHtml(title);
  return `<span>${escapeHtml(title.slice(0, divider))}</span><span>${escapeHtml(title.slice(divider))}</span>`;
}

function timeLabel(date: string, id = "") {
  const text = formatDate(date);
  return text ? `<time class="meta"${id ? ` id="${id}"` : ""} datetime="${escapeAttr(date)}">${escapeHtml(text)}</time>` : "";
}

type HomeData = {
  articles: readonly Article[];
  folders: readonly Folder[];
};

export function renderHome({ articles, folders }: HomeData) {
  const hero = articles[0];
  const title = hero ? articleDisplayTitle(hero) : "Website Turns Away";
  const intro = hero ? (title === hero.subtitle.trim() ? hero.summary : hero.subtitle || hero.summary) : "";
  const cover = hero ? coverUrl(hero.coverImage) : "";
  const coverTitle = cover ? `${title} · 文章封面` : "展馆，斜阳 · 概念配图";
  const coverAlt = cover ? title : "行人经过赭红色展馆的柱廊";
  const href = cover && hero ? articleCoverHref(hero) : editorialCoverHref;
  const storyRows = articles.map((article) => `<a class="story" href="${articleHref(article)}"><span class="seq">${escapeHtml(chapterNumber(article) || groupLabel(article.folder, folders))}</span><strong class="story-name">${escapeHtml(articleDisplayTitle(article))}</strong>${timeLabel(article.publishedAt)}<span aria-hidden="true">↗</span></a>`).join("");
  return `<section class="wrap" data-panel="home" aria-label="首页"><div class="feature"><div class="feature-copy">
    ${hero ? `<p class="kicker">${escapeHtml(articleSeries(hero, folders))}</p>` : ""}
    <h1>${showFeatureTitle(title)}</h1>${intro ? `<p class="intro">${escapeHtml(intro)}</p>` : ""}
    ${hero ? `<div class="actions"><a class="text-action" href="${articleHref(hero)}">阅读全文 <span aria-hidden="true">↗</span></a></div>` : ""}
  </div><figure><div class="cover"><a href="${href}" aria-label="${escapeAttr(`查看${coverTitle}`)}"><img id="cover-photo" src="${escapeAttr(cover || editorialCoverSrc)}" alt="${escapeAttr(coverAlt)}" fetchpriority="high" data-fallback-src="${placeholderSrc}"></a></div>
  <figcaption><span>${escapeHtml(coverTitle)}</span><a href="${href}">${cover ? "查看封面" : "查看照片"} <span aria-hidden="true">↗</span></a></figcaption></figure></div>
  <section class="journal" aria-labelledby="journal-title"><div class="section-line"><h2 id="journal-title">摄影手记 <i class="latin" lang="en">Journal</i></h2><a href="/catalog">全部目录 <span aria-hidden="true">→</span></a></div><div id="journal">${storyRows || "<p>暂时没有公开文章。</p>"}</div></section></section>`;
}

type CatalogData = {
  articles?: readonly Article[];
  articleFolders?: readonly Folder[];
  photos?: readonly Photo[];
  photoFolders?: readonly Folder[];
  section?: CatalogSection;
  filter?: string | null;
  folder?: string;
  filterHref?: (kind: CatalogSection, slug: string) => string;
};

function catalogItem(href: string, title: string, subtitle = "", photo?: Photo) {
  const thumb = photo ? `<img class="catalog-thumb" src="${escapeAttr(photo.thumbUrl || photo.imageUrl)}" alt="" loading="lazy" data-fallback-src="${placeholderSrc}">` : "";
  return `<a class="catalog-item" href="${href}">${thumb}<strong>${escapeHtml(title)}</strong>${subtitle ? `<small>${escapeHtml(subtitle)}</small>` : ""}<span class="push" aria-hidden="true">↗</span></a>`;
}

export function renderCatalog({
  articles = [],
  articleFolders = [],
  photos = [],
  photoFolders = [],
  section,
  filter,
  folder,
  filterHref,
}: CatalogData) {
  const articleGroups = articleFolders.map((info) => {
    const records = articles.filter((article) => article.folder === info.slug);
    return { info, section: "articles" as const, count: records.length, items: () => records.map((article) =>
      catalogItem(articleHref(article), articleDisplayTitle(article), chapterNumber(article) || article.subtitle || article.summary)
    ).join("") };
  }).filter(({ count }) => count > 0);
  const photoGroups = photoFolders.map((info) => {
    const records = photos.filter((photo) => photo.folder === info.slug);
    return { info, section: "images" as const, count: records.length, items: () => records.map((photo) =>
      catalogItem(photoHref(photo), photo.title || photo.id, photo.description, photo)
    ).join("") };
  }).filter(({ count }) => count > 0);
  const groups = [...articleGroups, ...photoGroups];
  const filterPath = filterHref || ((kind: CatalogSection, slug: string) => section
    ? folderHref(kind, slug)
    : `/catalog?group=${encodeURIComponent(`${kind}:${slug}`)}`);
  const selected = groups.find((group) => (section ? group.section === section && group.info.slug === folder : `${group.section}:${group.info.slug}` === filter));
  const shown = selected ? [selected] : groups;
  const type = (kind: CatalogSection) => kind === "articles" ? "文章" : "照片";
  const allHref = section ? `/${section}` : "/catalog";
  const total = articles.length + photos.length;
  const filterLinks = (kind: CatalogSection) => {
    const items = groups.filter((group) => group.section === kind);
    if (!items.length) return "";
    return `<h2>${type(kind)}</h2>${items.map(({ info, count, section: itemSection }) =>
      `<a href="${escapeAttr(filterPath(itemSection, info.slug))}" aria-label="${escapeAttr(`${type(kind)}分组 ${info.label}`)}"${info === selected?.info ? ' aria-current="page"' : ""}><span>${escapeHtml(info.label)}</span><small>${count}</small></a>`
    ).join("")}`;
  };
  const title = section === "articles" ? "文章栏目" : section === "images" ? "图片栏目" : "作品目录";
  const english = section === "articles" ? "Articles" : section === "images" ? "Photos" : "Index";
  const counts = [
    section !== "images" ? `${articles.length} 篇文章` : "",
    section !== "articles" ? `${photos.length} 张照片` : "",
  ].filter(Boolean).join(" / ");
  return `<section class="wrap" data-panel="catalog" aria-label="${title}"><header class="catalog-head"><h1>${escapeHtml(folder && selected ? selected.info.label : title)}<i class="latin" lang="en">${english}</i></h1><span class="meta">${counts}</span></header>
  <div class="shelf"><nav class="shelf-nav" aria-label="按内容分组筛选"><a href="${allHref}"${selected ? "" : ' aria-current="page"'}><span>全部</span><small>${total}</small></a>${filterLinks("articles")}${filterLinks("images")}</nav>
  <div class="group-content"><h2 id="group-title">${escapeHtml(folder && selected ? `全部${type(selected.section)}` : selected?.info.label || "全部分组")}</h2><div id="groups">${shown.map((group) => `<section class="catalog-group">${selected ? "" : `<h3><a href="${escapeAttr(folderHref(group.section, group.info.slug))}">${escapeHtml(group.info.label)}</a><span class="group-type">${type(group.section)}</span></h3>`}${selected && group.info.description && group.info.description !== "未命名归档" ? `<p class="group-description">${escapeHtml(group.info.description)}</p>` : ""}${group.items()}</section>`).join("") || "<p>暂时没有公开作品。</p>"}</div></div></div></section>`;
}

type ReadingData = {
  article: Article & { markdown?: string; tags?: string[] };
  folder?: Folder;
  previous?: ArticleLink;
  next?: ArticleLink;
};

export function renderArticle({ article, folder, previous, next }: ReadingData) {
  const title = articleDisplayTitle(article);
  const { html, headings } = markdownWithOutline(article.markdown || "");
  const cover = coverUrl(article.coverImage);
  const toc = headings.length ? `<details class="read-toc" open><summary>本篇小节</summary><nav id="read-links" aria-label="本篇小节">${headings.map(({ id, label, level }) =>
    `<a href="#${encodeURIComponent(id)}" data-level="${level}">${escapeHtml(label)}</a>`
  ).join("")}</nav></details>` : "";
  const adjacent = (link: ArticleLink | undefined, label: string) => link
    ? `<a href="${articleHref(link)}">${label} · ${escapeHtml(articleDisplayTitle(link))}</a>` : "";
  return `<section class="reading" data-panel="article" aria-label="读文章"><header class="read-head">
    <a class="kicker" id="read-series" href="${folderHref("articles", article.folder)}">${escapeHtml(articleSeries(article, folder ? [folder] : []))}</a>
    <h1 id="read-title">${escapeHtml(title)}</h1>${timeLabel(article.publishedAt, "read-date")}${article.subtitle && title !== article.subtitle.trim() ? `<p class="read-subtitle">${escapeHtml(article.subtitle)}</p>` : ""}
  </header>
  <div class="read-grid${toc ? "" : " read-grid-solo"}">${toc}<div><article class="read-prose article-body" id="read-body" aria-labelledby="read-title">
    ${article.summary && article.summary !== article.subtitle && article.summary !== title ? `<p class="read-summary">${escapeHtml(article.summary)}</p>` : ""}
    ${cover ? `<figure class="article-cover"><a href="${articleCoverHref(article)}"><img src="${escapeAttr(cover)}" alt="${escapeAttr(title)}" loading="eager" data-fallback-src="${placeholderSrc}"></a></figure>` : ""}
    ${html}</article>
    ${article.tags?.length ? `<ul class="read-tags" aria-label="标签">${article.tags.map((tag) => `<li>${escapeHtml(tag)}</li>`).join("")}</ul>` : ""}
    <nav class="read-foot" id="read-foot" aria-label="前后篇">${adjacent(previous, "上一篇")}${adjacent(next, "下一篇")}<a href="/catalog">返回目录 <span aria-hidden="true">→</span></a></nav>
  </div></div></section>`;
}

type Frame = { mode: string; label: string; caption?: string };
type PhotoScreen = {
  title: string;
  collection: string;
  src: string;
  alt: string;
  caption: string;
  frames: readonly Frame[];
  concept?: boolean;
  link?: { href: string; label: string };
  position?: { index: number; total: number; previous?: PhotoLink; next?: PhotoLink };
};

const standardFrames: readonly Frame[] = [
  { mode: "contain", label: "全景" },
  { mode: "wide", label: "铺满" },
  { mode: "detail", label: "细部" },
];

const conceptFrames: readonly Frame[] = [
  { mode: "wide", label: "全景", caption: "站远一点，看人走过柱廊。" },
  { mode: "columns", label: "柱廊", caption: "阴影逐根掠过廊柱。" },
  { mode: "person", label: "行人", caption: "有人沿着墙边，走进最后一片光里。" },
];

function photoScreen({ title, collection, src, alt, caption, frames, concept, link, position }: PhotoScreen, details = "") {
  const [initialFrame] = frames;
  const move = (photo: PhotoLink | undefined, arrow: string, label: string) => photo
    ? `<a href="${photoHref(photo)}" aria-label="${label}">${arrow}</a>`
    : `<span aria-disabled="true" aria-label="${label}">${arrow}</span>`;
  return `<section data-panel="photo" class="cinema" aria-label="照片查看"><div class="screen" data-frame="${initialFrame.mode}"${concept ? " data-concept-photo" : ""}>
    <img id="view-photo" src="${escapeAttr(src)}" alt="${escapeAttr(alt)}" fetchpriority="high" data-fallback-src="${placeholderSrc}">
    <div class="film-copy"><p class="kicker" id="collection">${escapeHtml(collection)}</p><h1 id="photo-title">${escapeHtml(title)}</h1><p id="caption" aria-live="polite">${escapeHtml(caption)}</p></div>
    <p class="photo-error" role="status" hidden>照片暂时无法加载。</p>
  </div><div class="strip"><div class="control-line"><h2>取景</h2><div class="frames" aria-label="切换取景" hidden>${frames.map(({ mode, label, caption: frameCaption }, index) =>
    `<button type="button" data-frame="${mode}" aria-pressed="${index === 0}"${frameCaption ? ` data-caption="${escapeAttr(frameCaption)}"` : ""}>${label}</button>`
  ).join("")}</div>
  ${position ? `<nav class="move" aria-label="切换照片">${move(position.previous, "←", "上一张照片")}<span class="count">${position.index + 1} / ${position.total}</span>${move(position.next, "→", "下一张照片")}</nav>` : ""}
  ${link ? `<a class="photo-return" href="${link.href}">${link.label} <span aria-hidden="true">→</span></a>` : ""}</div>${details}</div></section>`;
}

export function renderConceptPhoto() {
  return photoScreen({
    title: "展馆，斜阳",
    collection: "影像习作 / 概念配图",
    src: editorialCoverSrc,
    alt: "夕照下的建筑与独行的人",
    caption: conceptFrames[0].caption || "",
    frames: conceptFrames,
    concept: true,
    link: { href: "/images", label: "全部照片" },
  });
}

export function renderArticleCover(article: Article) {
  const src = coverUrl(article.coverImage);
  if (!src) return "";
  const title = articleDisplayTitle(article);
  return photoScreen({
    title,
    collection: "文章封面",
    src,
    alt: title,
    caption: title === article.subtitle.trim() ? article.summary : article.subtitle || article.summary,
    frames: standardFrames,
    link: { href: articleHref(article), label: "返回文章" },
  });
}

export function renderError(title: string, message: string, backHref = "/catalog", backLabel = "返回目录") {
  return `<section class="wrap" data-panel="catalog"><header class="catalog-head"><h1>${escapeHtml(title)}</h1></header><p class="group-description">${escapeHtml(message)}</p><a class="text-action" href="${escapeAttr(backHref)}">${escapeHtml(backLabel)} <span aria-hidden="true">→</span></a></section>`;
}

type MapShell = {
  endpoint: string;
  focus: string;
  intro: string;
  detail?: boolean;
};

function photoMap({ endpoint, focus, intro, detail }: MapShell) {
  return `<section class="photo-map-shell${detail ? " detail" : ""}"${detail ? ' aria-labelledby="photo-location-title" data-photo-detail-map' : ""} data-photo-map-root data-endpoint="${escapeAttr(endpoint)}" data-focus="${escapeAttr(focus)}">
    ${intro}
    ${detail ? '<button class="button secondary" type="button" data-map-load>加载地图</button>' : ""}
    <div class="photo-map-feedback"><p class="photo-map-status" data-map-status role="status" aria-live="polite" hidden></p>
      <div class="photo-map-error-actions"><button class="button secondary" type="button" data-map-retry hidden>重试加载</button>${detail ? '<a class="button quiet" href="/images" data-map-return hidden>返回照片列表</a>' : '<button class="button quiet" type="button" data-map-return hidden>返回照片列表</button>'}</div>
    </div>
    <button class="photo-map-reset button quiet" type="button" data-map-reset hidden disabled>复位视野</button>
    <div class="photo-map-canvas" data-map-canvas role="region" aria-label="${detail ? "照片位置地图" : "公开照片地图"}" hidden></div>
    ${detail ? `<a class="text-link" href="/images?view=map&amp;photo=${encodeURIComponent(focus)}">在全部照片地图中查看</a>` : ""}
  </section>`;
}

type ImageIndex = {
  photos: readonly Photo[];
  folders: readonly Folder[];
  withLocation: number;
  focus?: string;
};

export function renderImages({ photos, folders, withLocation, focus = "" }: ImageIndex) {
  const cards = photos.map((photo) => `<a class="record-card" href="${photoHref(photo)}"><span class="record-thumb"><img src="${escapeAttr(photo.thumbUrl || photo.imageUrl)}" alt="" loading="lazy" data-fallback-src="${placeholderSrc}"></span>
    <span class="record-body"><strong class="record-title">${escapeHtml(photo.title || photo.id)}</strong>${photo.description ? `<span class="record-summary">${escapeHtml(photo.description)}</span>` : ""}<span class="record-meta meta">${escapeHtml(groupLabel(photo.folder, folders))}${photo.capturedAt ? ` · ${escapeHtml(formatDate(photo.capturedAt))}` : ""}</span></span></a>`).join("");
  const folderLinks = folders.map((folder) => catalogItem(
    folderHref("images", folder.slug), folder.label, folder.description
  )).join("");
  const grid = cards ? `<div class="record-grid">${cards}</div>` : "<p>暂时没有公开照片。</p>";
  const intro = `<div class="photo-map-intro"><p class="photo-map-note">打开地图会从 OpenStreetMap 加载第三方地图数据。地点按每张照片的公开精度显示。</p><p class="meta">${withLocation} 张有公开位置 / ${photos.length - withLocation} 张无公开位置</p></div>`;
  return `<section class="wrap" data-panel="catalog" data-photo-map-page aria-labelledby="images-title">
    <header class="catalog-head"><h1 id="images-title">图片栏目<i class="latin" lang="en">Photos</i></h1><span class="meta">${photos.length} 张照片 / ${folders.length} 个分组</span></header>
    <div class="photo-view-switch" role="tablist" aria-label="图片浏览方式">
      <button id="photo-tab-photos" type="button" role="tab" aria-selected="true" aria-controls="photo-panel-photos" tabindex="0" data-photo-view="photos">照片</button>
      <button id="photo-tab-map" type="button" role="tab" aria-selected="false" aria-controls="photo-panel-map" tabindex="-1" data-photo-view="map">地图</button>
    </div>
    <section id="photo-panel-photos" class="photo-list-panel" role="tabpanel" aria-labelledby="photo-tab-photos" tabindex="-1" data-photo-list-panel>
      ${grid}${folderLinks ? `<nav class="catalog-group photo-folders" aria-label="照片分组"><h3>照片分组</h3>${folderLinks}</nav>` : ""}
    </section>
    <section id="photo-panel-map" class="photo-map-panel" role="tabpanel" aria-labelledby="photo-tab-map" tabindex="-1" data-photo-map-panel hidden>
      ${photoMap({ endpoint: "/api/images/map", focus, intro })}
      <details class="photo-map-list"><summary>使用列表浏览照片</summary>${grid}</details>
    </section>
  </section>`;
}

type PhotoDetails = {
  photo: Photo;
  folder?: Folder;
  hasLocation: boolean;
  index: number;
  total: number;
  previous?: PhotoLink;
  next?: PhotoLink;
};

const precisionLabels = {
  exact: "精确 · 约 1 m",
  approximate: "附近 · 约 1 km",
  city: "城市级 · 约 10 km",
};

export function renderPhoto({ photo, folder, hasLocation, index, total, previous, next }: PhotoDetails) {
  const title = photo.title || photo.id;
  const label = folder?.label || photo.folder;
  const camera = photo.camera;
  const precision = precisionLabels[photo.location.precision];
  const focus = `${photo.folder}/${photo.id}`;
  const info = metaRows([
    ["拍摄时间", formatDate(photo.capturedAt, true)],
    ["地点", photo.location.label],
    ["公开精度", hasLocation ? precision : ""],
    ["相机", [camera?.make, camera?.model, camera?.lens].filter(Boolean).join(" / ")],
    ["ISO", camera?.iso],
    ["曝光", [camera?.aperture, camera?.shutter].filter(Boolean).join(" / ")],
  ]);
  const map = hasLocation ? photoMap({
    focus,
    endpoint: `/api/images/map?photo=${encodeURIComponent(focus)}`,
    detail: true,
    intro: `<div class="photo-map-intro"><h2 id="photo-location-title">拍摄位置</h2><p class="photo-map-note">${escapeHtml(photo.location.label || "公开位置")} / ${escapeHtml(precision)}。打开地图会从 OpenStreetMap 加载第三方地图数据。</p></div>`,
  }) : "";
  return photoScreen({
    title,
    collection: `照片 / ${label}`,
    src: photo.imageUrl,
    alt: photo.alt || title,
    caption: photo.description,
    frames: standardFrames,
    position: { index, total, previous, next },
  }, `<div class="photo-details"><section class="photo-metadata" aria-labelledby="photo-metadata-title">
    <h2 id="photo-metadata-title">照片信息</h2>${info}<div class="photo-metadata-links"><a href="${folderHref("images", photo.folder)}">${escapeHtml(label)}</a><a href="/images">全部照片 →</a></div>
  </section>${map}</div>`);
}
