import { createFileRoute } from "@tanstack/react-router";
import { Copy, MessageCircle, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { Page } from "@/components/Shell";
import { Button } from "@/components/ui/button";
import { useShop, whatsappLink, type ShopProduct } from "@/lib/shop";

export const Route = createFileRoute("/lojinha")({
  head: () => ({
    meta: [
      { title: "Lojinha dos Mamutes" },
      {
        name: "description",
        content: "Produtos oficiais dos Mamutes da Igreja Batista Belém — peça o seu pelo WhatsApp ou pague no Pix.",
      },
      { property: "og:title", content: "Lojinha dos Mamutes" },
      {
        property: "og:description",
        content: "Produtos oficiais dos Mamutes — peça o seu pelo WhatsApp ou pague no Pix.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Lojinha,
});

function ProductCard({
  product,
  whatsapp,
  pix,
}: {
  product: ShopProduct;
  whatsapp: string;
  pix: string;
}) {
  const message = `Olá! Quero pedir: ${product.name}${product.price ? ` (${product.price})` : ""} — Lojinha dos Mamutes`;
  const copyPix = async () => {
    try {
      await navigator.clipboard.writeText(pix);
      toast.success("Chave Pix copiada!");
    } catch {
      toast.error("Não foi possível copiar a chave Pix.");
    }
  };
  return (
    <article className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card">
      {product.image ? (
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          className="aspect-square w-full object-cover"
        />
      ) : (
        <div className="grid aspect-square w-full place-items-center bg-muted">
          <ShoppingBag className="h-8 w-8 text-muted-foreground" />
        </div>
      )}
      <div className="flex flex-1 flex-col gap-1 p-3">
        <h3 className="font-semibold leading-tight text-foreground break-words">{product.name}</h3>
        {product.price && <p className="font-display text-lg text-gold">{product.price}</p>}
        {product.description && (
          <p className="text-sm text-muted-foreground break-words">{product.description}</p>
        )}
        <div className="mt-auto flex flex-col gap-2 pt-2">
          {whatsapp && (
            <Button asChild size="sm" className="w-full">
              <a href={whatsappLink(whatsapp, message)} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="h-4 w-4" /> Pedir no WhatsApp
              </a>
            </Button>
          )}
          {pix && (
            <Button variant="outline" size="sm" className="w-full" onClick={copyPix}>
              <Copy className="h-4 w-4" /> Pagar no Pix
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}

function Lojinha() {
  const { content } = useShop();
  return (
    <Page kicker="Produtos da manada" title={content.title}>
      {content.intro && <p className="mb-5 text-muted-foreground">{content.intro}</p>}
      {content.products.length === 0 && (
        <div className="rounded-2xl border border-dashed border-border p-6 text-center">
          <ShoppingBag className="mx-auto h-8 w-8 text-muted-foreground" />
          <p className="mt-2 text-muted-foreground">Em breve os produtos vão aparecer aqui.</p>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        {content.products.map((p) => (
          <ProductCard
            key={p.id}
            product={p}
            whatsapp={p.whatsapp?.trim() || content.whatsapp}
            pix={p.pix?.trim() || content.pix}
          />
        ))}
      </div>
    </Page>
  );
}
