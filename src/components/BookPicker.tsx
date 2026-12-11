import { useMemo, useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { BOOKS } from "@/lib/bible";
import { searchBooks } from "@/lib/book-search";

const NEW_TESTAMENT = BOOKS.findIndex((b) => b.en === "matthew");

/**
 * Book selector with a search box: type part of the book's name ("samuel", "mat") or its
 * abbreviation ("Sl", "Mt") instead of scrolling through 66 books. Escolhido o livro, mostra
 * os capítulos dele — assim a passagem inteira é escolhida num lugar só.
 *
 * Pode abrir sozinho (pelo próprio botão) ou ser aberto de fora, com `open`/`onOpenChange`.
 */
export function BookPicker({
  bookIdx,
  className,
  onPick,
  open: openProp,
  onOpenChange,
  hideTrigger = false,
}: {
  bookIdx: number;
  className?: string;
  /** O capítulo vem quando a pessoa escolhe um; sem ele, vale o capítulo 1. */
  onPick: (book: number, chapter?: number) => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  hideTrigger?: boolean;
}) {
  const [selfOpen, setSelfOpen] = useState(false);
  const open = openProp ?? selfOpen;
  const setOpen = (next: boolean) => {
    if (onOpenChange) onOpenChange(next);
    else setSelfOpen(next);
  };
  const [query, setQuery] = useState("");
  /** Livro escolhido, esperando o capítulo. */
  const [chapterOf, setChapterOf] = useState<number | null>(null);
  const results = useMemo(() => searchBooks(query), [query]);

  const close = () => {
    setOpen(false);
    setQuery("");
    setChapterOf(null);
  };
  const pick = (book: number) => setChapterOf(book);
  const pickChapter = (book: number, chapter: number) => {
    onPick(book, chapter);
    close();
  };

  const bookButton = (i: number) => (
    <li key={i}>
      <button
        type="button"
        onClick={() => pick(i)}
        className={`flex min-h-12 w-full items-center rounded-xl border px-3 text-left text-base font-semibold ${i === bookIdx ? "border-primary bg-primary/10 text-primary" : "border-border bg-card text-foreground hover:border-primary"}`}
      >
        {BOOKS[i]!.pt}
      </button>
    </li>
  );

  return (
    <>
      {!hideTrigger && (
        <button
          type="button"
          aria-label={`Livro: ${BOOKS[bookIdx]?.pt}. Toque para buscar outro livro`}
          onClick={() => setOpen(true)}
          className={`${className ?? ""} flex w-full items-center justify-between gap-2 text-left`}
        >
          <span className="truncate">{BOOKS[bookIdx]?.pt}</span>
          <span className="flex shrink-0 items-center gap-1 text-muted-foreground">
            <Search className="h-4 w-4" />
            <ChevronDown className="h-4 w-4" />
          </span>
        </button>
      )}

      <Dialog open={open} onOpenChange={(o) => (o ? setOpen(true) : close())}>
        <DialogContent
          aria-describedby={undefined}
          className="flex max-h-[90vh] w-[calc(100%-1.5rem)] max-w-md flex-col gap-3 rounded-2xl p-4"
        >
          <DialogTitle className="font-display text-xl uppercase">
            {chapterOf === null ? "Escolha o livro" : `${BOOKS[chapterOf]!.pt} · capítulo`}
          </DialogTitle>
          {chapterOf !== null ? (
            <>
              <button
                type="button"
                onClick={() => setChapterOf(null)}
                className="-mt-1 self-start rounded-lg px-1 text-sm font-semibold text-primary underline"
              >
                ← Trocar de livro
              </button>
              <ul className="-mx-1 grid min-h-0 flex-1 grid-cols-5 gap-2 overflow-y-auto px-1 pb-1">
                {Array.from({ length: BOOKS[chapterOf]!.ch }, (_, i) => (
                  <li key={i}>
                    <button
                      type="button"
                      onClick={() => pickChapter(chapterOf, i + 1)}
                      className="flex h-12 w-full items-center justify-center rounded-xl border border-border bg-card text-base font-bold text-foreground hover:border-primary"
                    >
                      {i + 1}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (results[0] !== undefined) pick(results[0]);
                }}
              >
                <label className="relative block">
                  <span className="sr-only">Buscar livro</span>
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
                  <input
                    autoFocus
                    type="search"
                    inputMode="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Digite o nome do livro"
                    className="h-12 w-full rounded-xl border border-border bg-background pl-10 pr-3 text-base text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </label>
              </form>

              <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1">
                {query.trim() ? (
                  results.length ? (
                    <ul className="grid grid-cols-2 gap-2">{results.map(bookButton)}</ul>
                  ) : (
                    <p className="py-6 text-center text-base text-muted-foreground">
                      Nenhum livro encontrado.
                    </p>
                  )
                ) : (
                  <>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                      Antigo Testamento
                    </p>
                    <ul className="mb-4 grid grid-cols-2 gap-2">
                      {BOOKS.slice(0, NEW_TESTAMENT).map((_, i) => bookButton(i))}
                    </ul>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                      Novo Testamento
                    </p>
                    <ul className="grid grid-cols-2 gap-2">
                      {BOOKS.slice(NEW_TESTAMENT).map((_, i) => bookButton(NEW_TESTAMENT + i))}
                    </ul>
                  </>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
