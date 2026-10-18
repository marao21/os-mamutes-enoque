import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, Globe } from "lucide-react";
import { Page } from "@/components/Shell";
import { Button } from "@/components/ui/button";
import { useMissions } from "@/lib/missions";

export const Route = createFileRoute("/missoes")({
  head: () => ({
    meta: [
      { title: "Missões — Os Mamutes" },
      { name: "description", content: "Contribua via Pix com as missões da Igreja Batista Belém." },
      { property: "og:title", content: "Missões — Os Mamutes" },
      {
        property: "og:description",
        content: "Contribua via Pix com as missões da Igreja Batista Belém.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Missions,
});

function Missions() {
  const { content, isLoading, isError } = useMissions();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const [qrError, setQrError] = useState(false);
  useEffect(() => {
    if (!canvas.current || isLoading || isError) return;
    setQrError(false);
    QRCode.toCanvas(canvas.current, content.pix, {
      width: 256,
      margin: 4,
      errorCorrectionLevel: "M",
    }).catch(() => setQrError(true));
  }, [content.pix, isLoading, isError]);
  useEffect(() => {
    if (!copied) return;
    const timeout = window.setTimeout(() => setCopied(false), 2500);
    return () => window.clearTimeout(timeout);
  }, [copied]);
  return (
    <Page title="Missões">
      <section className="mx-auto max-w-md space-y-5 py-4 text-center">
        <Globe className="mx-auto h-9 w-9 text-gold" />
        <h1 className="font-display text-3xl uppercase text-foreground">{content.title}</h1>
        <p className="whitespace-pre-line text-muted-foreground">{content.body}</p>
        <div className="border-y border-border py-5">
          <p className="text-lg font-semibold text-foreground">{content.invitation}</p>
          <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
            <p className="font-display text-2xl text-gold">{content.monthly}</p>
            <span className="text-muted-foreground">ou</span>
            <p className="font-display text-2xl text-gold">{content.yearly}</p>
          </div>
        </div>
        {isLoading ? (
          <p role="status">Carregando Pix…</p>
        ) : isError ? (
          <p role="alert" className="text-destructive">
            Não foi possível carregar o Pix. Tente novamente mais tarde.
          </p>
        ) : (
          <>
            <canvas
              ref={canvas}
              aria-label="QR Code Pix para Missões"
              role="img"
              className="mx-auto max-w-full rounded-lg"
            />
            {qrError && (
              <p role="alert" className="text-destructive">
                QR Code indisponível. Use o Pix copia e cola.
              </p>
            )}
            <p className="text-gold">Valor livre</p>
            <label htmlFor="missions-copy" className="block text-left text-sm font-semibold">
              Pix copia e cola
            </label>
            <textarea
              id="missions-copy"
              readOnly
              value={content.pix}
              className="min-h-28 w-full break-all rounded-lg border border-border bg-muted p-3 font-mono text-sm text-foreground"
            />
            <Button
              className="w-full"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(content.pix);
                  setCopied(true);
                  setCopyError(false);
                } catch {
                  setCopyError(true);
                }
              }}
            >
              {copied ? <Check /> : <Copy />}
              {copied ? "Pix copiado" : "Copiar Pix de Missões"}
            </Button>
            {copyError && (
              <p role="alert" className="text-destructive">
                Não foi possível copiar. Selecione e copie o código acima.
              </p>
            )}
          </>
        )}
      </section>
    </Page>
  );
}
