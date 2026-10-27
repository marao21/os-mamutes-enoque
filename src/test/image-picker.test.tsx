import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

const uploadMedia = vi.fn();
const mediaUploadReady = vi.fn(() => true);
vi.mock("@/lib/media-upload", () => ({ uploadMedia, mediaUploadReady }));

const { ImagePicker } = await import("@/components/ImagePicker");

const choose = (name = "foto.png") =>
  fireEvent.change(screen.getByLabelText(/Adicionar imagem/), {
    target: { files: [new File(["x"], name, { type: "image/png" })] },
  });

describe("adding a picture in the panel", () => {
  beforeEach(() => {
    uploadMedia.mockReset();
    mediaUploadReady.mockReturnValue(true);
  });
  afterEach(() => vi.restoreAllMocks());

  it("sends the file and keeps the link it gives back", async () => {
    uploadMedia.mockResolvedValue("https://arquivos.example/abc/foto.png");
    const onChange = vi.fn();
    render(<ImagePicker value="" label="imagem do topo" onChange={onChange} />);

    // There is no address to type: the file itself is the way in.
    expect(screen.queryByPlaceholderText(/Cole o endereço/)).toBeNull();
    choose();

    await waitFor(() =>
      expect(onChange).toHaveBeenCalledWith("https://arquivos.example/abc/foto.png"),
    );
  });

  it("shows the picture already chosen and lets it be taken out", () => {
    const onChange = vi.fn();
    render(
      <ImagePicker value="https://arquivos.example/abc/foto.png" label="x" onChange={onChange} />,
    );

    expect(screen.getByRole("presentation")).toHaveAttribute(
      "src",
      "https://arquivos.example/abc/foto.png",
    );
    fireEvent.click(screen.getByRole("button", { name: "Tirar a imagem" }));
    expect(onChange).toHaveBeenCalledWith("");
  });

  it("falls back to an address while the file store is not set up", () => {
    mediaUploadReady.mockReturnValue(false);
    const onChange = vi.fn();
    render(<ImagePicker value="" label="x" onChange={onChange} />);

    fireEvent.change(screen.getByPlaceholderText(/Cole o endereço/), {
      target: { value: "https://outro.example/foto.png" },
    });
    expect(onChange).toHaveBeenCalledWith("https://outro.example/foto.png");
  });
});
