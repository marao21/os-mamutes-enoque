import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Pause, Play, Radio, Search } from "lucide-react";
import { Page } from "@/components/Shell";
import { Input } from "@/components/ui/input";
import { useRadio, useStations } from "@/lib/radio";

export const Route = createFileRoute("/radio")({
  head: () => ({
    meta: [
      { title: "Rádio Mamutes Online — Os Mamutes" },
      {
        name: "description",
        content: "Ouça rádios gospel ao vivo no app dos Mamutes, mesmo fora do app.",
      },
      { property: "og:title", content: "Rádio Mamutes Online" },
      { property: "og:description", content: "Rádios gospel ao vivo no app dos Mamutes." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RadioPage,
});

function RadioPage() {
  const navigate = useNavigate({ from: "/radio" });
  const stations = useStations();
  const { current, status, play, toggle } = useRadio();
  const [q, setQ] = useState("");
  const list = stations.filter((s) => s.name.toLowerCase().includes(q.trim().toLowerCase()));
  const choose = (s: (typeof stations)[number]) => {
    if (current?.id === s.id) {
      toggle();
      return;
    }
    play(s);
    navigate({ to: "/" });
  };
  return (
    <Page title="Rádio Mamutes">
      <section className="mb-4 rounded-2xl border border-gold bg-hero p-4 text-center">
        <Radio className="mx-auto h-8 w-8 text-gold" />
        <h1 className="mt-1 font-display text-2xl uppercase text-foreground">
          Rádio Mamutes Online
        </h1>
        <p className="text-xs text-muted-foreground">
          Escolha uma rádio. Ela continua tocando enquanto você usa o app.
        </p>
      </section>
      <div className="relative mb-3">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Procurar rádio…"
          className="pl-9"
        />
      </div>
      <ul className="space-y-2 pb-20">
        {list.map((s) => {
          const on = current?.id === s.id && (status === "playing" || status === "loading");
          return (
            <li key={s.id}>
              <button
                onClick={() => choose(s)}
                className={`flex w-full items-center gap-3 rounded-xl border bg-card p-3 text-left ${current?.id === s.id ? "border-primary" : "border-border"}`}
              >
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
                  {on ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-foreground">{s.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {current?.id === s.id
                      ? status === "loading"
                        ? "Carregando…"
                        : status === "error"
                          ? "Não conseguiu tocar agora"
                          : on
                            ? "Tocando ao vivo"
                            : "Pausada"
                      : "Ao vivo"}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
        {list.length === 0 && (
          <p className="text-center text-sm text-muted-foreground">Nenhuma rádio encontrada.</p>
        )}
      </ul>
    </Page>
  );
}
