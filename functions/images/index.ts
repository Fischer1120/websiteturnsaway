import { listPhotos, toPublicPhotoForPublic } from "../_shared/content";
import { renderImages } from "../_shared/editorial";
import { canonicalRedirect, htmlPage } from "../_shared/html";
import type { FunctionContext } from "../_shared/responses";

export const onRequestGet = async ({ request, env }: FunctionContext) => {
  const redirect = canonicalRedirect(request);
  if (redirect) return redirect;

  const { photos: records, folders } = await listPhotos(env);
  const photos = await Promise.all(records.map((photo) => toPublicPhotoForPublic(env, photo)));
  const withLocation = records.filter((photo) => Number.isFinite(photo.location.latitude) && Number.isFinite(photo.location.longitude)).length;
  const focus = new URL(request.url).searchParams.get("photo") || "";
  return htmlPage({
    title: "图片栏目",
    description: "浏览 Website Turns Away 的公开照片及拍摄位置。",
    page: "photo",
    body: renderImages({ photos, folders, withLocation, focus }),
  });
};
