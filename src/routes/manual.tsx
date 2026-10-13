import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Page } from "@/components/Shell";
import { useManual } from "@/lib/manual";

export const Route = createFileRoute("/manual")({
  head: () => ({
    meta: [
      { title: "Manual do Mamute — Os Mamutes" },
      { name: "description", content: "Um guia prático para a manada: hino, visão, missão, compromisso e a Trilha do Mamute." },
      { property: "og:title", content: "Manual do Mamute" },
      { property: "og:description", content: "Um guia prático para a manada da Igreja Batista Belém." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ManualPage,
});

function ManualPage() {
  const sections = useManual();
  const [open, setOpen] = useState<string | null>(sections[0]?.id ?? null);
  return (
    <Page title="Manual">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">Um guia prático para a manada</p>
      <h1 className="mb-4 font-display text-3xl uppercase text-foreground">Manual do Mamute</h1>
      <div className="space-y-2">
        {sections.map((s) => (
          <section key={s.id} className="rounded-2xl border border-border bg-card">
            <button onClick={() => setOpen(open === s.id ? null : s.id)} className="flex w-full items-center justify-between p-4 text-left font-semibold text-foreground">
              {s.title}
              <ChevronDown className={`h-5 w-5 transition-transform ${open === s.id ? "rotate-180" : ""}`} />
            </button>
            {open === s.id && (
              <div className="space-y-3 px-4 pb-4 text-sm leading-relaxed text-muted-foreground">
                {s.body.split(/\n\s*\n/).map((p, i) => <p key={i} className="whitespace-pre-line">{p}</p>)}
              </div>
            )}
          </section>
        ))}
      </div>
    </Page>
  );
}
