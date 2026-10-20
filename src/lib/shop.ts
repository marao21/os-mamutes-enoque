import { useOverride } from "@/lib/overrides";

export type ShopProduct = {
  id: string;
  name: string;
  price: string;
  description: string;
  image: string;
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
  return {
    ...query,
    content: {
      ...DEFAULT_SHOP,
      ...data,
      products: Array.isArray(data?.products) ? data.products : DEFAULT_SHOP.products,
    } as ShopContent,
  };
}

/** Keeps only digits so the number works in a wa.me link. */
export function whatsappLink(phone: string, message: string): string {
  const digits = phone.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
