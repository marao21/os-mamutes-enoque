import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSaveOverride } from "@/lib/overrides";
import { DEFAULT_SHOP, useShop, type ShopContent, type ShopProduct } from "@/lib/shop";

export function ShopEditor() {
  const { content } = useShop();
  const save = useSaveOverride();
  const [form, setForm] = useState<ShopContent>(DEFAULT_SHOP);
  useEffect(() => {
    setForm(content);
  }, [content]);

  const upd = (p: Partial<ShopContent>) => setForm((f) => ({ ...f, ...p }));
  const updProduct = (i: number, p: Partial<ShopProduct>) =>
    setForm((f) => ({
      ...f,
      products: f.products.map((x, j) => (j === i ? { ...x, ...p } : x)),
    }));
  const moveProduct = (i: number, d: number) =>
    setForm((f) => {
      const n = [...f.products];
      const j = i + d;
      if (j < 0 || j >= n.length) return f;
      const t = n[i]!;
      n[i] = n[j]!;
      n[j] = t;
      return { ...f, products: n };
    });

  const handleSave = async () => {
    for (const p of form.products) {
      if (!p.name.trim()) {
        toast.error("Todo produto precisa de um nome.");
        return;
      }
      if (p.whatsapp && p.whatsapp.replace(/\D/g, "").length < 10) {
        toast.error(`O WhatsApp do produto "${p.name}" precisa do DDD e do número (ex.: 73999998888).`);
        return;
      }
      if (p.image && !/^https:\/\//.test(p.image.trim())) {
        toast.error(`A foto do produto "${p.name}" precisa de um link começando com https://.`);
        return;
      }
    }
    try {
      await save("lojinha", form);
      toast.success("Lojinha salva");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <div className="space-y-3">
      <div className="space-y-2 rounded-xl border border-border bg-card p-3">
        <p className="font-display text-lg uppercase text-gold">Configurações da lojinha</p>
        <div>
          <Label className="text-xs">Título da aba</Label>
          <Input value={form.title} onChange={(e) => upd({ title: e.target.value })} />
        </div>
        <div>
          <Label className="text-xs">Texto de apresentação</Label>
          <Input value={form.intro} onChange={(e) => upd({ intro: e.target.value })} />
        </div>
      </div>

      {form.products.map((p, i) => (
        <div key={p.id} className="space-y-2 rounded-xl border border-border bg-card p-3">
          <div className="flex gap-1">
            <Input
              value={p.name}
              placeholder="Nome do produto (ex.: Camiseta Mamutes)"
              onChange={(e) => updProduct(i, { name: e.target.value })}
            />
            <Button size="icon" variant="ghost" aria-label="Subir produto" onClick={() => moveProduct(i, -1)}>
              <ArrowUp className="h-4 w-4" />
            </Button>
            <Button size="icon" variant="ghost" aria-label="Descer produto" onClick={() => moveProduct(i, 1)}>
              <ArrowDown className="h-4 w-4" />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              aria-label="Remover produto"
              onClick={() =>
                confirm("Remover este produto?") &&
                setForm((f) => ({ ...f, products: f.products.filter((_, j) => j !== i) }))
              }
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <div>
              <Label className="text-xs">Preço (ex.: R$ 50)</Label>
              <Input value={p.price} onChange={(e) => updProduct(i, { price: e.target.value })} />
            </div>
            <div>
              <Label className="text-xs">Link da foto (https://…)</Label>
              <Input
                value={p.image}
                placeholder="https://…"
                onChange={(e) => updProduct(i, { image: e.target.value.trim() })}
              />
            </div>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <div>
              <Label className="text-xs">WhatsApp do pedido (DDD + número)</Label>
              <Input
                value={p.whatsapp ?? ""}
                placeholder="73999998888"
                inputMode="numeric"
                onChange={(e) => updProduct(i, { whatsapp: e.target.value })}
              />
            </div>
            <div>
              <Label className="text-xs">Chave Pix deste produto</Label>
              <Input value={p.pix ?? ""} onChange={(e) => updProduct(i, { pix: e.target.value })} />
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Sem WhatsApp ou Pix, o botão correspondente não aparece para este produto.
          </p>
          <div>
            <Label className="text-xs">Descrição (opcional)</Label>
            <Input
              value={p.description}
              onChange={(e) => updProduct(i, { description: e.target.value })}
            />
          </div>
          {/^https:\/\//.test(p.image) && (
            <img src={p.image} alt="" className="max-h-32 rounded-lg" />
          )}
        </div>
      ))}

      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          onClick={() =>
            setForm((f) => ({
              ...f,
              products: [
                ...f.products,
                {
                  id: crypto.randomUUID(),
                  name: "",
                  price: "",
                  description: "",
                  image: "",
                  whatsapp: f.products.at(-1)?.whatsapp ?? f.whatsapp,
                  pix: f.products.at(-1)?.pix ?? f.pix,
                },
              ],
            }))
          }
        >
          <Plus className="h-4 w-4" /> Novo produto
        </Button>
        <Button onClick={handleSave}>Salvar lojinha</Button>
      </div>
    </div>
  );
}
