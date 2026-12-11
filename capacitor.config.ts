import type { CapacitorConfig } from "@capacitor/cli";

// O app roda inteiramente do pacote instalado: nada de servidor nem de endereço
// externo (sem `server.url`). O conteúdo das abas vem direto do Supabase e a
// Bíblia, os hinos e as imagens já viajam dentro do APK.
const config: CapacitorConfig = {
  appId: "br.com.osmamutes.app",
  appName: "Os Mamutes",
  webDir: ".output/public",
  android: {
    // A WebView serve os arquivos como https://localhost, o mesmo esquema do
    // site, para que o Supabase e os links absolutos (/assets, /bible) funcionem.
    allowMixedContent: false,
  },
  server: {
    androidScheme: "https",
  },
};

export default config;
