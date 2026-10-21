import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Megaphone } from "lucide-react";
import { Page } from "@/components/Shell";
import { AvisoLink, AvisoTarget } from "@/components/HomeFeed";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { usePublished, type Announcement } from "@/lib/content";

export const Route = createFileRoute("/avisos")({
  head: () => ({
    meta: [
      { title: "Avisos — Os Mamutes" },
      { name: "description", content: "Todos os avisos dos líderes dos Mamutes." },
      { property: "og:title", content: "Avisos — Os Mamutes" },
      { property: "og:description", content: "Todos os avisos dos líderes dos Mamutes." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AvisosPage,
});

const dateFormat = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "long" });
const formatDate = (iso: string) => dateFormat.format(new Date(iso));

/** Every published announcement stays here, even after the Home popup is closed. */
function AvisosPage() {
  const avisos = usePublished<Announcement>("announcements", "created_at", false);
  const [openId, setOpenId] = useState<string | null>(null);
  const open = avisos.find((a) => a.id === openId);

  return (
    <Page kicker="Recados dos líderes" title="Avisos">
      <header className="mb-4 flex items-center gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gold/15 text-gold">
          <Megaphone className="h-5 w-5" />
        </span>
        <div>
          <h1 className="font-display text-3xl uppercase leading-tight text-foreground">Avisos</h1>
          <p className="text-sm text-muted-foreground">Toque em um aviso para ver completo</p>
        </div>
      </header>
      {avisos.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-6 text-center">
          <Megaphone className="mx-auto h-8 w-8 text-muted-foreground" />
          <p className="mt-2 text-muted-foreground">Nenhum aviso no momento.</p>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3">
          {avisos.map((a) => (
            <li key={a.id}>
              <button
                type="button"
                onClick={() => setOpenId(a.id)}
                className="flex h-full w-full flex-col overflow-hidden rounded-2xl border border-border bg-card text-left transition-colors hover:border-gold"
              >
                {a.image_url ? (
                  <img
                    src={a.image_url}
                    alt=""
                    loading="lazy"
                    className="aspect-square w-full bg-secondary object-cover object-top"
                  />
                ) : (
                  <span className="flex aspect-square w-full items-center justify-center bg-gold/10 text-gold">
                    <Megaphone className="h-10 w-10" />
                  </span>
                )}
                <span className="block p-2.5">
                  <span className="block text-[0.65rem] font-semibold uppercase tracking-widest text-gold">
                    {formatDate(a.created_at)}
                  </span>
                  <span className="mt-0.5 line-clamp-2 block font-display text-base uppercase leading-tight text-foreground">
                    {a.title}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={Boolean(open)} onOpenChange={(o) => !o && setOpenId(null)}>
        <DialogContent
          aria-describedby={undefined}
          className="max-h-[90vh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl border border-gold/60 bg-card p-4"
        >
          {open && (
            <article>
              <p className="pr-6 text-xs font-semibold uppercase tracking-widest text-gold">
                {formatDate(open.created_at)}
              </p>
              <DialogTitle className="mt-1 pr-6 font-display text-xl uppercase leading-tight text-foreground">
                {open.title}
              </DialogTitle>
              {open.image_url && (
                <div className="mt-3">
                  <AvisoTarget url={open.link_url ?? ""} className="block">
                    <img src={open.image_url} alt="" className="w-full rounded-xl object-contain" />
                  </AvisoTarget>
                </div>
              )}
              {open.body && (
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                  {open.body}
                </p>
              )}
              {open.link_url && <AvisoLink url={open.link_url} />}
            </article>
          )}
        </DialogContent>
      </Dialog>
    </Page>
  );
}
