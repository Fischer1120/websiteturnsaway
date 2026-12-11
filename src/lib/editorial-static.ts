import type { PublicPhotoRecord } from "../../functions/_shared/content";
import { renderError } from "../../functions/_shared/editorial";
import { htmlPage, type EditorialPage } from "../../functions/_shared/html";
import type { PhotoMetadata } from "./content";

export function hasPublicLocation(photo: PhotoMetadata) {
  return Number.isFinite(photo.location.latitude) && Number.isFinite(photo.location.longitude);
}

export function publicPhoto(photo: PhotoMetadata): PublicPhotoRecord {
  const { objectKey, thumbKey, location, ...record } = photo;
  const { label, precision } = location;
  void objectKey;
  void thumbKey;
  return {
    ...record,
    location: { label, precision: precision === "exact" || precision === "approximate" ? precision : "city" },
  };
}

export function notFoundPage(page: EditorialPage, title: string, message: string, href?: string, label?: string) {
  return htmlPage({ title, description: message, page, status: 404, body: renderError(title, message, href, label) });
}
