/**
 * Images the leader chooses in the panel. They are kept in the app's own image store
 * ("page-images"), which only accepts pictures and is read through a short-lived address, so a
 * saved image is referred to by the name it was stored under rather than by a public link.
 */

import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

/** An image saved in the app's store (`path`) or taken from another site (`url`). */
export type StoredImage = { path?: string; url?: string; alt?: string };

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};
export const MAX_IMAGE_MB = 5;
export const IMAGE_HELP = `Use JPG, PNG, WebP ou GIF de até ${MAX_IMAGE_MB} MB.`;

/** Sends an image to the app's store and gives back the name it was saved under. */
export async function uploadPageImage(file: File): Promise<string> {
  const ext = EXTENSIONS[file.type];
  if (!ext || file.size > MAX_IMAGE_MB * 1024 * 1024) throw new Error(IMAGE_HELP);
  const path = `${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage
    .from("page-images")
    .upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw error;
  return path;
}

/**
 * The address to show an image at: empty while it is being worked out, and `error` when the
 * picture could not be reached.
 */
export function useImageSrc(path?: string, url = "") {
  const [src, setSrc] = useState(path ? "" : url);
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    setError(false);
    if (!path) {
      setSrc(/^https:\/\//.test(url) ? url : "");
      return;
    }
    setSrc("");
    void supabase.storage
      .from("page-images")
      .createSignedUrl(path, 3600)
      .then(({ data, error }) => {
        if (!active) return;
        setSrc(data?.signedUrl ?? "");
        setError(!!error);
      });
    return () => {
      active = false;
    };
  }, [path, url]);
  return { src, error, failed: () => setError(true) };
}
