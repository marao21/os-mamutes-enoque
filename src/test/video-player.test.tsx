import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { VideoPlayer } from "@/components/VideoPlayer";

describe("shared video viewer", () => {
  it("opens only the video in a dark dialog and stops it when closed", () => {
    render(<VideoPlayer videoId="dQw4w9WgXcQ" title="Estudo bíblico" />);
    expect(document.querySelector("iframe")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Assistir Estudo bíblico" }));
    const dialog = screen.getByRole("dialog", { name: "Estudo bíblico" });
    expect(dialog).toHaveClass("bg-video-backdrop", "video-viewer");
    const iframe = dialog.querySelector("iframe");
    expect(iframe).toHaveAttribute(
      "src",
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&rel=0&playsinline=1",
    );
    expect(iframe).toHaveAttribute("allowfullscreen");
    fireEvent.click(screen.getByRole("button", { name: "Fechar vídeo" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.querySelector("iframe")).toBeNull();
  });
});
