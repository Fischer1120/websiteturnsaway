import { listPhotos, toPublicPhotoForPublic } from "../../_shared/content";
import { renderError, renderPhoto } from "../../_shared/editorial";
import { canonicalRedirect, htmlPage } from "../../_shared/html";
import { param, type FunctionContext } from "../../_shared/responses";
import { isPublicId, isSlug } from "../../_shared/validators";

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
  const photoId = param(params.photoId);
  if (!isSlug(folder) || !isPublicId(photoId)) return errorPage(400, "路径无效", "这张照片的路径无效。");

  const { folders, photos } = await listPhotos(env);
  const index = photos.findIndex(({ folder: group, id }) => group === folder && id === photoId);
  const record = photos[index];
  if (!record) return errorPage(404, "没有找到照片", "这张照片暂时无法查看。");

  const photo = await toPublicPhotoForPublic(env, record);
  const title = photo.title || photo.id;
  return htmlPage({
    title,
    description: photo.description || photo.alt || title,
    page: "photo",
    body: renderPhoto({
      photo,
      folder: folders.find(({ slug }) => slug === folder),
      hasLocation: Number.isFinite(record.location.latitude) && Number.isFinite(record.location.longitude),
      index,
      total: photos.length,
      previous: photos.length > 1 ? photos.at(index - 1) : undefined,
      next: photos.length > 1 ? photos[(index + 1) % photos.length] : undefined,
    }),
  });
};
