import type { APIRoute } from "astro";
import { toPublicPhotoMapPoint } from "../../functions/_shared/content";
import { isPublicId, isSlug } from "../../functions/_shared/validators";
import { getPhotos } from "./content";

export const GET: APIRoute = ({ url }) => {
  const headers = { "Cache-Control": "no-store" };
  const filter = url.searchParams.get("photo");
  const [folder, id, extra] = filter ? filter.split("/") : [];
  if (filter && (extra !== undefined || !isSlug(folder || "") || !isPublicId(id || ""))) {
    return Response.json({
      ok: false,
      error: { code: "invalid_request", message: "Invalid photo filter." },
    }, { status: 400, headers });
  }

  const photos = getPhotos().filter((photo) => !filter || (photo.folder === folder && photo.id === id));
  const data = photos
    .map((photo) => toPublicPhotoMapPoint(photo, photo.thumbUrl))
    .filter((point) => point !== undefined);
  return Response.json({ ok: true, data }, { headers });
};
