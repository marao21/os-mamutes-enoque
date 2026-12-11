import { Capacitor } from "@capacitor/core";

/**
 * Se estamos rodando dentro do app instalado pela loja (APK/AAB) em vez do site.
 * No app nativo todos os arquivos vêm do próprio pacote: não há service worker,
 * não há tela de "instale o app" e não há servidor para funções de servidor.
 */
export function isNativeApp(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}
