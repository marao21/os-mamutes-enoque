import { useOverride } from "@/lib/overrides";

export type GalleryItem = {
  id: string;
  kind: "image" | "video";
  url: string;
  caption: string;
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
