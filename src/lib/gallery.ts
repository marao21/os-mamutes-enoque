import { useOverride } from "@/lib/overrides";

export type GalleryItem = {
  id: string;
  kind: "image" | "video";
  url: string;
  caption: string;
  /** Pinned items stay at the top of the album. */
  pinned?: boolean;
};
export type GalleryAlbum = {
  id: string;
  title: string;
  items: GalleryItem[];
};

export const DEFAULT_GALLERY: GalleryAlbum[] = [];

export function useGallery(): GalleryAlbum[] {
  const { data } = useOverride<GalleryAlbum[]>("galeria");
  return Array.isArray(data) ? data : DEFAULT_GALLERY;
}

/** Pinned items first; otherwise keeps saved order (newest are saved first). */
export function sortAlbumItems(items: GalleryItem[]): GalleryItem[] {
  return [...items.filter((i) => i.pinned), ...items.filter((i) => !i.pinned)];
}
