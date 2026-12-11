import { listPublicArticles, listPublicPhotos } from "../_shared/content";
import { renderCatalog } from "../_shared/editorial";
import { canonicalRedirect, htmlPage } from "../_shared/html";
import type { FunctionContext } from "../_shared/responses";

export const onRequestGet = async (context: FunctionContext) => {
  const redirect = canonicalRedirect(context.request);
  if (redirect) return redirect;

  const [{ articles, folders: articleFolders }, { photos, folders: photoFolders }] = await Promise.all([
    listPublicArticles(context.env),
    listPublicPhotos(context.env),
  ]);
  const filter = new URL(context.request.url).searchParams.get("group");
  return htmlPage({
    title: "作品目录",
    description: "按分组查找 Website Turns Away 的公开文章与照片。",
    page: "catalog",
    body: renderCatalog({ articles, articleFolders, photos, photoFolders, filter }),
  });
};
