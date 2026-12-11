import { getArticle } from "../../../_shared/content";
import { articleDisplayTitle, renderArticleCover, renderError } from "../../../_shared/editorial";
import { canonicalRedirect, htmlPage } from "../../../_shared/html";
import { param, type FunctionContext } from "../../../_shared/responses";
import { isSlug } from "../../../_shared/validators";

export const onRequestGet = async ({ request, params, env }: FunctionContext) => {
  const redirect = canonicalRedirect(request);
  if (redirect) return redirect;

  const folder = param(params.folder);
  const slug = param(params.slug);
  const article = isSlug(folder) && isSlug(slug) ? await getArticle(env, folder, slug) : undefined;
  const body = article ? renderArticleCover(article) : "";
  if (article && body) {
    const title = articleDisplayTitle(article);
    return htmlPage({
      title: `${title} · 文章封面`,
      description: article.summary || article.subtitle || title,
      page: "photo",
      body,
    });
  }

  const title = "没有找到封面";
  const description = "这篇文章的封面暂时不可用。";
  return htmlPage({
    status: 404, title, description, page: "photo",
    body: renderError(title, description, "/images", "浏览照片"),
  });
};
