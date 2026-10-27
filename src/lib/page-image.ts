/**
 * Showing a picture the leader chose. New ones are links (see media-upload), but pages made
 * earlier point at a file kept in the app's own image store, read through a short-lived address,
 * so both have to keep working.
 */

import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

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
