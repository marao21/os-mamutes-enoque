import type { ReactNode } from "react";
import {
  BookMarked,
  BookOpen,
  CalendarDays,
  FileText,
  Globe,
  HandCoins,
  Images,
  LayoutGrid,
  Megaphone,
  PlayCircle,
  Radio,
  ShieldCheck,
  ShoppingBag,
  Timer,
  Type,
  UserCog,
  Users,
} from "lucide-react";
import { SystemPagesEditor } from "@/components/SystemPagesEditor";
import {
  PecadoEditor,
  PlanEditor,
  RadioEditor,
  TempoEditor,
  TextsEditor,
} from "@/components/ContentEditors";
import { ManualEditor } from "@/components/ManualEditor";
import { MissionsEditor } from "@/components/MissionsEditor";
import { GalleryEditor } from "@/components/GalleryEditor";
import { ShopEditor } from "@/components/ShopEditor";
import { AvisosTab } from "@/components/admin/AvisosTab";
import { VideosTab } from "@/components/admin/VideosTab";
import { PaginasTab } from "@/components/admin/PaginasTab";
import { PixTab } from "@/components/admin/PixTab";
import { DevocionalTab } from "@/components/admin/DevocionalTab";
import { MembrosTab } from "@/components/admin/MembrosTab";
import { AdminsTab } from "@/components/admin/AdminsTab";

export type AdminSection = {
  id: string;
  label: string;
  description: string;
  Icon: typeof Megaphone;
  render: () => ReactNode;
};

/** Leader panel menu: each group is a heading on the panel home, each section a card. */
export const ADMIN_GROUPS: { title: string; sections: AdminSection[] }[] = [
  {
    title: "Recados",
    sections: [
      {
        id: "avisos",
        label: "Avisos",
        description: "Recados que aparecem no topo da Home",
        Icon: Megaphone,
        render: () => <AvisosTab />,
      },
      {
        id: "videos",
        label: "Vídeos da Home",
        description: "Vídeos do YouTube em destaque",
        Icon: PlayCircle,
        render: () => <VideosTab />,
      },
    ],
  },
  {
    title: "Home e abas",
    sections: [
      {
        id: "abas",
        label: "Organizar Home e abas",
        description: "Ordem dos cards da Home e conteúdo extra de cada aba",
        Icon: LayoutGrid,
        render: () => <SystemPagesEditor />,
      },
      {
        id: "textos",
        label: "Textos das abas",
        description: "Títulos e frases que aparecem no app",
        Icon: Type,
        render: () => <TextsEditor />,
      },
      {
        id: "paginas",
        label: "Páginas criadas",
        description: "Páginas novas com fotos, textos e vídeos",
        Icon: FileText,
        render: () => <PaginasTab />,
      },
    ],
  },
  {
    title: "Leitura e oração",
    sections: [
      {
        id: "devocional",
        label: "Diário da Expedição",
        description: "Devocionais de cada dia",
        Icon: BookOpen,
        render: () => <DevocionalTab />,
      },
      {
        id: "plano",
        label: "Plano de leitura",
        description: "Capítulos de cada dia do plano",
        Icon: CalendarDays,
        render: () => <PlanEditor />,
      },
      {
        id: "pecado",
        label: "Pecado, Aqui Não!",
        description: "Temporadas e leituras de cada dia",
        Icon: ShieldCheck,
        render: () => <PecadoEditor />,
      },
      {
        id: "manual",
        label: "Manual do Mamute",
        description: "Capítulos e vídeos do manual",
        Icon: BookMarked,
        render: () => <ManualEditor />,
      },
      {
        id: "tempo",
        label: "Tempo com Deus",
        description: "Tempo e alarme do timer de oração",
        Icon: Timer,
        render: () => <TempoEditor />,
      },
    ],
  },
  {
    title: "Ofertas e ministério",
    sections: [
      {
        id: "pix",
        label: "Oferta (Pix)",
        description: "Chaves Pix e QR Codes",
        Icon: HandCoins,
        render: () => <PixTab />,
      },
      {
        id: "missoes",
        label: "Missões",
        description: "Pix e textos de contribuição",
        Icon: Globe,
        render: () => <MissionsEditor />,
      },
      {
        id: "lojinha",
        label: "Lojinha",
        description: "Produtos, preços e contato",
        Icon: ShoppingBag,
        render: () => <ShopEditor />,
      },
      {
        id: "galeria",
        label: "Galeria",
        description: "Álbuns de fotos e vídeos",
        Icon: Images,
        render: () => <GalleryEditor />,
      },
      {
        id: "radio",
        label: "Rádios",
        description: "Estações da Rádio Mamutes",
        Icon: Radio,
        render: () => <RadioEditor />,
      },
    ],
  },
  {
    title: "Pessoas",
    sections: [
      {
        id: "admins",
        label: "Líderes",
        description: "Quem pode acessar este painel",
        Icon: UserCog,
        render: () => <AdminsTab />,
      },
      {
        id: "membros",
        label: "Cadastros",
        description: "Emails de quem se cadastrou no app",
        Icon: Users,
        render: () => <MembrosTab />,
      },
    ],
  },
];

export const ADMIN_SECTIONS = ADMIN_GROUPS.flatMap((group) => group.sections);

/** Accepts current ids plus the old `?tab=sistema&sec=…` links. */
export function resolveAdminSection(tab: unknown, sec: unknown): AdminSection | undefined {
  const find = (id: unknown) => ADMIN_SECTIONS.find((section) => section.id === id);
  if (tab === "sistema") return find(sec) ?? find("abas");
  return find(tab);
}
