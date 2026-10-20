import { useMemo } from "react";
import { useOverride } from "@/lib/overrides";

export type ShopProduct = {
  id: string;
  name: string;
  price: string;
  description: string;
  image: string;
  /** Per-product contacts; fall back to the shop-wide ones for older products. */
  whatsapp?: string;
  pix?: string;
};
export type ShopContent = {
  title: string;
  intro: string;
  whatsapp: string;
  pix: string;
  products: ShopProduct[];
};

export const DEFAULT_SHOP: ShopContent = {
  title: "Lojinha dos Mamutes",
  intro: "Produtos da manada — peça o seu!",
  whatsapp: "",
  pix: "",
  products: [],
};

export function useShop() {
  const query = useOverride<Partial<ShopContent>>("lojinha");
  const data = query.data;
  // Memoized so editors syncing from it don't reset the form on every render.
  const content = useMemo(
    () =>
      ({
        ...DEFAULT_SHOP,
        ...data,
        products: Array.isArray(data?.products) ? data.products : DEFAULT_SHOP.products,
      }) as ShopContent,
    [data],
  );
  return { ...query, content };
}

/** Keeps only digits so the number works in a wa.me link. */
export function whatsappLink(phone: string, message: string): string {
  const digits = phone.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
