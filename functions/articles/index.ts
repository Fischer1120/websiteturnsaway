import { listPublicArticles } from "../_shared/content";
import { renderCatalog } from "../_shared/editorial";
import { canonicalRedirect, htmlPage } from "../_shared/html";
import type { FunctionContext } from "../_shared/responses";

export const onRequestGet = async ({ request, env }: FunctionContext) => {
  const redirect = canonicalRedirect(request);
  if (redirect) return redirect;

  const { articles, folders: articleFolders } = await listPublicArticles(env);
  return htmlPage({
    title: "文章栏目",
    description: "按分组浏览 Website Turns Away 的公开文章。",
    page: "article",
    body: renderCatalog({ section: "articles", articles, articleFolders }),
  });
};
