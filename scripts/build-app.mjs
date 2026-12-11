// Gera o app como site estático (modo SPA), sem servidor nenhum.
//   node scripts/build-app.mjs          → pacote do APK/Windows (sem service worker)
//   node scripts/build-app.mjs --site   → site para hospedar e instalar como PWA
// Existe como script em vez de "NATIVE_BUILD=1 vite build" porque essa forma de
// definir variável não funciona no Windows, onde os pacotes são gerados.
import { spawn } from "node:child_process";
import { copyFile, rm, writeFile } from "node:fs/promises";

const OUT = ".output/public";
const site = process.argv.includes("--site");

const vite = spawn("npx", ["vite", "build"], {
  stdio: "inherit",
  shell: process.platform === "win32",
  env: { ...process.env, NATIVE_BUILD: "1" },
});

vite.on("exit", async (code) => {
  if (code) process.exit(code);
  // No modo SPA o TanStack Start grava a casca em _shell.html e deixa o servidor
  // servi-la em qualquer rota. Aqui não há servidor: o endereço raiz abre
  // index.html, então a casca precisa ter esse nome.
  await copyFile(`${OUT}/_shell.html`, `${OUT}/index.html`);

  if (site) {
    // Hospedagem de arquivos estáticos (Cloudflare Pages, Netlify…): qualquer
    // rota que não seja arquivo devolve a casca, e o app navega por conta própria.
    await writeFile(`${OUT}/_redirects`, "/*    /index.html   200\n");
    console.log("\n[site] pronto para hospedar: index.html, _redirects e o service worker.");
    return;
  }

  // Dentro do APK e do app de Windows todos os arquivos já são locais, e um
  // cache antigo do service worker faria o app continuar numa versão anterior
  // depois de atualizado.
  await rm(`${OUT}/sw.js`, { force: true });
  console.log("\n[app] index.html gerado a partir de _shell.html; sw.js removido do pacote.");
});
