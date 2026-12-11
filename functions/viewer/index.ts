import { listPhotos } from "../_shared/content";
import { photoHref } from "../_shared/editorial";
import { canonicalRedirect, contentRedirect } from "../_shared/html";
import type { FunctionContext } from "../_shared/responses";

export const onRequestGet = async ({ request, env }: FunctionContext) => {
  const redirect = canonicalRedirect(request);
  if (redirect) return redirect;

  const { photos } = await listPhotos(env);
  return contentRedirect(request, photos[0] ? photoHref(photos[0]) : "/images");
};
