// Copia o build do app para dentro da pasta do aplicativo de Windows.
import { cp, rm } from "node:fs/promises";

const FROM = ".output/public";
const TO = "desktop/web";

await rm(TO, { recursive: true, force: true });
await cp(FROM, TO, { recursive: true });
console.log(`[windows] ${FROM} copiado para ${TO}`);
