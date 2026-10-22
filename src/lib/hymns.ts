import { useQuery } from "@tanstack/react-query";

/** Stanzas keep their line breaks; `c` is the chorus, sung after every stanza; `a` credits. */
export type Hymn = { n: string; t: string; s: string[]; c?: string; a?: string };

export const HYMNALS = [
  { id: "cantor", label: "Cantor Cristão" },
  { id: "harpa", label: "Harpa Cristã" },
  { id: "coletanea", label: "Coletânea" },
] as const;
export type HymnalId = (typeof HYMNALS)[number]["id"];

export function isHymnalId(value: unknown): value is HymnalId {
  return HYMNALS.some((h) => h.id === value);
}

export function useHymnal(id: HymnalId) {
  return useQuery({
    queryKey: ["hymnal", id],
    queryFn: async (): Promise<Hymn[]> => {
      const response = await fetch(`/hinos/${id}.json`);
      if (!response.ok) throw new Error("Não foi possível abrir o hinário.");
      return response.json();
    },
    staleTime: Infinity,
    gcTime: Infinity,
  });
}

export const normalizeSearch = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
