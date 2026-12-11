import { listArticles } from "../../_shared/content";
import { articleDisplayTitle, renderArticle, renderError } from "../../_shared/editorial";
import { canonicalRedirect, htmlPage } from "../../_shared/html";
import { param, type FunctionContext } from "../../_shared/responses";
import { isSlug } from "../../_shared/validators";

function errorPage(status: number, title: string, description: string) {
  return htmlPage({
    status, title, description, page: "article",
    body: renderError(title, description, "/articles", "返回文章栏目"),
  });
}

export const onRequestGet = async ({ request, params, env }: FunctionContext) => {
  const redirect = canonicalRedirect(request);
  if (redirect) return redirect;

  const folder = param(params.folder);
  const slug = param(params.slug);
  if (!isSlug(folder) || !isSlug(slug)) return errorPage(400, "路径无效", "这篇文章的路径无效。");

  const { articles, folders } = await listArticles(env);
  const index = articles.findIndex((record) => record.folder === folder && record.slug === slug);
  const article = articles[index];
  if (!article) return errorPage(404, "没有找到文章", "这篇文章暂时无法阅读。");

  const title = articleDisplayTitle(article);
  return htmlPage({
    title,
    description: article.summary || article.subtitle || title,
    page: "article",
    body: renderArticle({
      article,
      folder: folders.find((record) => record.slug === folder),
      previous: articles[index + 1],
      next: articles[index - 1],
    }),
  });
};
