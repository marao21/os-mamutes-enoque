import { useOverride } from "@/lib/overrides";

export const DEFAULT_MISSIONS = {
  title: "Missões",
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