import { useQuery } from "@tanstack/react-query";
import { db } from "@/lib/content";
import type { PageBlock } from "@/lib/page-blocks";

export const SYSTEM_TABS = [
  { slug: "home", path: "/", label: "Home" },
  { slug: "plano", path: "/plano", label: "Plano" },
  { slug: "biblia", path: "/biblia", label: "Bíblia" },
  { slug: "oferta", path: "/oferta", label: "Oferta" },
  { slug: "pecado", path: "/pecado", label: "Pecado" },
  { slug: "devocional", path: "/devocional", label: "Diário da Expedição" },
  { slug: "tempo-com-deus", path: "/tempo-com-deus", label: "Tempo com Deus" },
  { slug: "missoes", path: "/missoes", label: "Missões" },
  { slug: "galeria", path: "/galeria", label: "Galeria" },
  { slug: "lojinha", path: "/lojinha", label: "Lojinha" },
  { slug: "hinos", path: "/hinos", label: "Hinos" },
  { slug: "avisos", path: "/avisos", label: "Avisos" },
] as const;
export type SystemSlug = (typeof SYSTEM_TABS)[number]["slug"];
export const HOME_SECTIONS = [
  { id: "reading", label: "Desafio Bíblico (leitura do dia)" },
  { id: "biblia", label: "Bíblia" },
  { id: "progress", label: "Plano de leitura" },
  { id: "devotional", label: "Diário da Expedição" },
  { id: "feed", label: "Vídeos da Home" },
  { id: "manual", label: "Manual do Mamute" },
  { id: "missoes", label: "Missões" },
  { id: "galeria", label: "Galeria" },
  { id: "lojinha", label: "Lojinha" },
  { id: "pecado", label: "Pecado, Aqui Não!" },
  { id: "oferta", label: "Oferta" },
  { id: "tempo", label: "Tempo com Deus" },
  { id: "radio", label: "Rádio Mamutes" },
  { id: "hinos", label: "Hinos" },
  { id: "avisos", label: "Mural de avisos" },
  { id: "pages", label: "Páginas criadas" },
] as const;
export type HomeSection = { id: (typeof HOME_SECTIONS)[number]["id"]; visible: boolean };
export type SystemPage = {
  slug: SystemSlug;
  title: string;
  intro: string;
  content_blocks: PageBlock[];
  content_position: "before" | "after";
  show_original: boolean;
  home_sections: HomeSection[];
  show_announcements: boolean;
  published: boolean;
};
export function defaultSystemPage(slug: SystemSlug): SystemPage {
  return {
    slug,
    title: "",
    intro: slug === "home" ? "Pronto para a palavra de hoje?" : "",
    content_blocks: [],
    content_position: "before",
    show_original: true,
    home_sections: HOME_SECTIONS.map(({ id }) => ({ id, visible: true })),
    show_announcements: true,
    published: true,
  };
}
export function normalizeHomeSections(sections: HomeSection[] | null | undefined): HomeSection[] {
  const seen = new Set<string>();
  const result: HomeSection[] = [];
  for (const section of sections ?? []) {
    if (HOME_SECTIONS.some(({ id }) => id === section.id) && !seen.has(section.id)) {
      seen.add(section.id);
      result.push({ id: section.id, visible: section.visible !== false });
    }
  }
  for (const { id } of HOME_SECTIONS) {
    if (seen.has(id)) continue;
    // The Bible card belongs among the first cards, right after the daily reading.
    const at = id === "biblia" ? result.findIndex((s) => s.id === "reading") + 1 : 0;
    if (at > 0) result.splice(at, 0, { id, visible: true });
    else result.push({ id, visible: true });
  }
  return result;
}
export function systemPageSlug(pathname: string): SystemSlug | undefined {
  return SYSTEM_TABS.find(({ path }) => path === (pathname.replace(/\/$/, "") || "/"))?.slug;
}
export function useSystemPage(slug: SystemSlug | undefined) {
  return useQuery<SystemPage | null>({
    queryKey: ["system-page", slug],
    enabled: !!slug,
    queryFn: async () => {
      if (!slug) return null;
      const { data, error } = await db
        .from("system_pages")
        .select("*")
        .eq("slug", slug)
        .eq("published", true)
        .maybeSingle();
      if (error) throw error;
      return data as SystemPage | null;
    },
    staleTime: 30_000,
    retry: 1,
  });
}
