import { listPhotos, toPublicPhotoForPublic } from "../../_shared/content";
import { renderCatalog, renderError } from "../../_shared/editorial";
import { canonicalRedirect, htmlPage } from "../../_shared/html";
import { param, type FunctionContext } from "../../_shared/responses";
import { isSlug } from "../../_shared/validators";

function errorPage(status: number, title: string, description: string) {
  return htmlPage({
    status, title, description, page: "photo",
    body: renderError(title, description, "/images", "返回图片栏目"),
  });
}

export const onRequestGet = async ({ request, params, env }: FunctionContext) => {
  const redirect = canonicalRedirect(request);
  if (redirect) return redirect;

  const folder = param(params.folder);
  if (!isSlug(folder)) return errorPage(400, "路径无效", "这个照片分组的路径无效。");

  const { folders: photoFolders } = await listPhotos(env);
  const info = photoFolders.find((record) => record.slug === folder);
  if (!info) return errorPage(404, "没有找到分组", "这个分组暂时没有公开照片。");

  const photos = await Promise.all(info.items.map((photo) => toPublicPhotoForPublic(env, photo)));
  return htmlPage({
    title: info.label,
    description: info.description,
    page: "photo",
    body: renderCatalog({ section: "images", photos, photoFolders, folder }),
  });
};
