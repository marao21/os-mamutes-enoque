import { describe, expect, it } from "vitest";
import { adminTarget } from "@/components/Shell";
import { resolveAdminSection } from "@/components/admin/sections";

describe("leader panel shortcut", () => {
  it("opens the matching section for tabs that have one", () => {
    expect(adminTarget("/pecado")).toEqual({ tab: "pecado" });
    expect(adminTarget("/p/encontro")).toEqual({ tab: "paginas" });
    expect(resolveAdminSection(adminTarget("/oferta").tab, undefined)?.label).toBe("Oferta (Pix)");
  });

  it("opens the panel home from Home and pages without a section", () => {
    expect(adminTarget("/")).toEqual({});
    expect(adminTarget("/hinos")).toEqual({});
    expect(resolveAdminSection(undefined, undefined)).toBeUndefined();
  });

  it("keeps old ?tab=sistema&sec=… links working", () => {
    expect(resolveAdminSection("sistema", "galeria")?.id).toBe("galeria");
    expect(resolveAdminSection("sistema", undefined)?.id).toBe("abas");
  });
});
