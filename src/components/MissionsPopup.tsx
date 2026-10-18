import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Globe } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useMissionsPopup } from "@/lib/missions";

const DISMISS_KEY = "mamutes-missoes-popup-mes";

function currentMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

// Aparece uma vez por mês; ao fechar, só volta no mês seguinte.
export function MissionsPopup() {
  const { content, isLoading } = useMissionsPopup();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (isLoading || !content.enabled) return;
    try {
      if (localStorage.getItem(DISMISS_KEY) !== currentMonth()) setOpen(true);
    } catch {
      setOpen(true);
    }
  }, [isLoading, content.enabled]);
  if (!content.enabled) return null;
  const close = () => {
    try {
      localStorage.setItem(DISMISS_KEY, currentMonth());
    } catch {
      /* sem armazenamento — apenas fecha */
    }
    setOpen(false);
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) close();
      }}
    >
      <DialogContent
        aria-describedby={undefined}
        className="w-[calc(100%-2rem)] max-w-sm gap-0 overflow-hidden rounded-3xl border border-gold/70 bg-card p-0 text-center shadow-elevated"
      >
        <DialogTitle className="sr-only">{content.title}</DialogTitle>
        <div className="relative bg-gradient-to-b from-gold/25 via-gold/5 to-transparent px-6 pb-7 pt-8">
          <Globe className="mx-auto h-10 w-10 text-gold" />
          <p className="mt-4 font-display text-xl uppercase text-foreground">{content.title}</p>
          {content.body && (
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
              {content.body}
            </p>
          )}
          <div className="mt-5 grid gap-2">
            <Button asChild className="w-full" onClick={close}>
              <Link to="/missoes">{content.go}</Link>
            </Button>
            <Button variant="ghost" className="w-full" onClick={close}>
              {content.yes}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
