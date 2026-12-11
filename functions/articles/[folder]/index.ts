import { listPublicArticles } from "../../_shared/content";
import { renderCatalog, renderError } from "../../_shared/editorial";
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
  if (!isSlug(folder)) return errorPage(400, "路径无效", "这个文章分组的路径无效。");

  const { articles, folders: articleFolders } = await listPublicArticles(env);
  const info = articleFolders.find((record) => record.slug === folder);
  if (!info || !info.count) return errorPage(404, "没有找到分组", "这个分组暂时没有公开文章。");

  return htmlPage({
    title: info.label,
    description: info.description,
    page: "article",
    body: renderCatalog({ section: "articles", articles, articleFolders, folder }),
  });
};
