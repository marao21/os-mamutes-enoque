import { useOverride } from "@/lib/overrides";
import { DEFAULT_MANUAL, type ManualSection } from "@/lib/manual-data";

export { DEFAULT_MANUAL, type ManualSection };

export function useManual(): ManualSection[] {
  const { data } = useOverride<ManualSection[]>("manual");
  return Array.isArray(data) && data.length ? data : DEFAULT_MANUAL;
}
