import { describe, expect, it } from "vitest";
import { embedUrl, isVideoFile } from "@/components/VideoPlayer";

describe("in-app video links", () => {
  it("turns video pages into embeddable players", () => {
    expect(embedUrl("https://vimeo.com/123456")).toBe(
      "https://player.vimeo.com/video/123456?autoplay=1",
    );
    expect(embedUrl("https://drive.google.com/file/d/AbC-1_x/view?usp=sharing")).toBe(
      "https://drive.google.com/file/d/AbC-1_x/preview",
    );
    expect(embedUrl("https://www.instagram.com/reel/Cx12_ab/?igsh=1")).toBe(
      "https://www.instagram.com/reel/Cx12_ab/embed",
    );
    expect(embedUrl("https://www.tiktok.com/@mamutes/video/7290000000000000000")).toBe(
      "https://www.tiktok.com/embed/v2/7290000000000000000",
    );
    expect(embedUrl("https://fb.watch/abc/")).toContain("facebook.com/plugins/video.php?href=");
  });

  it("recognises direct video files", () => {
    expect(isVideoFile("https://site.com/culto.mp4")).toBe(true);
    expect(isVideoFile("https://site.com/culto.MP4?token=1")).toBe(true);
    expect(isVideoFile("https://site.com/pagina")).toBe(false);
  });
});
