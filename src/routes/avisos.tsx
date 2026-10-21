import { createFileRoute } from "@tanstack/react-router";
import { Megaphone } from "lucide-react";
import { Page } from "@/components/Shell";
import { AvisoLink, AvisoTarget } from "@/components/HomeFeed";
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

/** Every published announcement stays here, even after the Home popup is closed. */
function AvisosPage() {
  const avisos = usePublished<Announcement>("announcements", "created_at", false);
  return (
    <Page kicker="Recados dos líderes" title="Avisos">
      <header className="mb-4 flex items-center gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gold/15 text-gold">
          <Megaphone className="h-5 w-5" />
        </span>
        <div>
          <h1 className="font-display text-3xl uppercase leading-tight text-foreground">Avisos</h1>
          <p className="text-sm text-muted-foreground">Todos os recados da manada</p>
        </div>
      </header>
      {avisos.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-6 text-center">
          <Megaphone className="mx-auto h-8 w-8 text-muted-foreground" />
          <p className="mt-2 text-muted-foreground">Nenhum aviso no momento.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {avisos.map((a) => (
            <li key={a.id}>
              <article className="overflow-hidden rounded-2xl border border-border bg-card p-4">
                <p className="text-xs font-semibold uppercase tracking-widest text-gold">
                  {dateFormat.format(new Date(a.created_at))}
                </p>
                <h2 className="mt-1 font-display text-xl uppercase leading-tight text-foreground">
                  {a.title}
                </h2>
                {a.image_url && (
                  <div className="mt-3">
                    <AvisoTarget url={a.link_url ?? ""} className="block">
                      <img
                        src={a.image_url}
                        alt=""
                        loading="lazy"
                        className="w-full rounded-xl object-contain"
                      />
                    </AvisoTarget>
                  </div>
                )}
                {a.body && (
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                    {a.body}
                  </p>
                )}
                {a.link_url && <AvisoLink url={a.link_url} />}
              </article>
            </li>
          ))}
        </ul>
      )}
    </Page>
  );
}
