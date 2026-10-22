import { readFileSync } from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { describe, expect, it } from "vitest";

type FetchEvent = { request: Request; respondWith: (r: Promise<Response>) => void };

/** Runs public/sw.js in a sandbox with an in-memory Cache Storage and a switchable network. */
function loadServiceWorker() {
  const stores = new Map<string, Map<string, Response>>();
  const caches = {
    open: async (name: string) => {
      if (!stores.has(name)) stores.set(name, new Map());
      const store = stores.get(name)!;
      const key = (r: Request | string) => (typeof r === "string" ? r : r.url);
      return {
        match: async (r: Request | string) => store.get(key(r))?.clone(),
        put: async (r: Request | string, res: Response) => void store.set(key(r), res),
      };
    },
    keys: async () => [...stores.keys()],
    delete: async (name: string) => stores.delete(name),
  };
  const net = { online: true, body: "[]" };
  const listeners: Record<string, (e: FetchEvent) => void> = {};
  const self = {
    location: { origin: "https://app.example" },
    addEventListener: (type: string, fn: (e: FetchEvent) => void) => (listeners[type] = fn),
  };
  const fetch = async () => {
    if (!net.online) throw new TypeError("Failed to fetch");
    return new Response(net.body, { status: 200 });
  };
  const source = readFileSync(path.resolve(__dirname, "../../public/sw.js"), "utf8");
  vm.runInNewContext(source, {
    self,
    caches,
    fetch,
    URL,
    Response,
    Request,
    setTimeout,
    clearTimeout,
    Promise,
  });
  const request = (url: string, init?: RequestInit) => {
    let result: Promise<Response> | undefined;
    listeners["fetch"]!({ request: new Request(url, init), respondWith: (r) => (result = r) });
    return result;
  };
  return { net, request };
}

const AVISOS = "https://abc.supabase.co/rest/v1/announcements?select=*&published=eq.true";

describe("service worker offline data", () => {
  it("serves the last Supabase answer when the network is gone", async () => {
    const sw = loadServiceWorker();
    sw.net.body = '[{"title":"Inspirativa"}]';
    expect(await (await sw.request(AVISOS))!.text()).toContain("Inspirativa");

    sw.net.online = false;
    const offline = await sw.request(AVISOS)!;
    expect(offline.status).toBe(200);
    expect(await offline.text()).toContain("Inspirativa");
  });

  it("prefers fresh data while online", async () => {
    const sw = loadServiceWorker();
    sw.net.body = '[{"title":"Antigo"}]';
    await sw.request(AVISOS);
    sw.net.body = '[{"title":"Novo"}]';
    expect(await (await sw.request(AVISOS))!.text()).toContain("Novo");
  });

  it("answers an empty list instead of failing for data never loaded", async () => {
    const sw = loadServiceWorker();
    sw.net.online = false;
    const res = await sw.request("https://abc.supabase.co/rest/v1/videos?select=*")!;
    expect(res.status).toBe(503);
    expect(await res.text()).toBe("[]");
  });

  it("does not touch Supabase auth requests", () => {
    const sw = loadServiceWorker();
    expect(sw.request("https://abc.supabase.co/auth/v1/user")).toBeUndefined();
  });
});

describe("hymn data files", () => {
  it("are precached by the service worker at the path the app reads", async () => {
    const { HYMN_DATA_PATH, HYMNALS } = await import("@/lib/hymns");
    const sw = readFileSync(path.resolve(__dirname, "../../public/sw.js"), "utf8");
    for (const { id } of HYMNALS) {
      const file = `${HYMN_DATA_PATH}/${id}.json`;
      expect(sw).toContain(`"${file}"`);
      expect(() => readFileSync(path.resolve(__dirname, `../../public${file}`))).not.toThrow();
    }
  });
});
