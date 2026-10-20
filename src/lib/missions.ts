import { useOverride } from "@/lib/overrides";
import missoesCardAsset from "@/assets/missoes-card.png.asset.json";

export const DEFAULT_MISSIONS = {
  title: "Missões",
  cardImage: missoesCardAsset.url,
  body: "Contribua com as missões da Igreja Batista Belém.",
  monthly: "R$ 3 por mês",
  yearly: "R$ 36 por ano",
  invitation: "Ajude a fazer a missão",
  pix: "00020126410014br.gov.bcb.pix0119ibabe.txf@gmail.com5204000053039865802BR5920IGREJA_BATISTA_BELEM6015Teixeira_de_Fre610945985-37262170513MISSOESPOUP066304E7F8",
};
export type MissionsContent = typeof DEFAULT_MISSIONS;
export function useMissions() {
  const query = useOverride<Partial<MissionsContent>>("missions");
  return { ...query, content: { ...DEFAULT_MISSIONS, ...query.data } };
}

export const DEFAULT_MISSIONS_POPUP = {
  enabled: true,
  title: "Você já contribuiu para as missões?",
  body: "Com R$ 3 por mês (ou R$ 36 por ano) você ajuda a fazer a missão.",
  yes: "Já contribuí",
  go: "Contribuir agora",
};
export type MissionsPopupContent = typeof DEFAULT_MISSIONS_POPUP;
export function useMissionsPopup() {
  const query = useOverride<Partial<MissionsPopupContent>>("missions_popup");
  return { ...query, content: { ...DEFAULT_MISSIONS_POPUP, ...query.data } };
}
