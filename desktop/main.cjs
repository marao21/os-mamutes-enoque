/**
 * Os Mamutes para Windows: a mesma tela do app, numa janela do computador.
 * Não existe servidor nenhum aqui — os arquivos saem da pasta `web`, que é o
 * build do app, e os dados vêm direto do Supabase, igual ao celular.
 */
const { app, BrowserWindow, protocol, shell } = require("electron");
const path = require("node:path");
const fs = require("node:fs");

const WEB = path.join(__dirname, "web");
// Esquema próprio em vez de file://: o app usa caminhos que começam com "/"
// (/assets, /bible) e precisa de uma origem de verdade para guardar o login.
const SCHEME = "app";
const HOME = `${SCHEME}://mamutes/`;

protocol.registerSchemesAsPrivileged([
  {
    scheme: SCHEME,
    privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true },
  },
]);

/** O arquivo pedido; se a rota não for um arquivo (/biblia, /hinos…), a tela inicial. */
function resolveFile(urlPath) {
  const base = path.resolve(WEB);
  const wanted = path.resolve(base, "." + path.posix.normalize(decodeURIComponent(urlPath)));
  if (wanted.startsWith(base) && fs.existsSync(wanted) && fs.statSync(wanted).isFile()) return wanted;
  return path.join(base, "index.html");
}

// O tipo vai declarado em cada resposta: o navegador recusa um módulo de
// JavaScript servido como página, e era isso que acontecia ao adivinhar.
const TIPOS = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".mp3": "audio/mpeg",
  ".wasm": "application/wasm",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
};

async function responder(urlPath) {
  const file = resolveFile(urlPath);
  const tipo = TIPOS[path.extname(file).toLowerCase()] ?? "application/octet-stream";
  return new Response(await fs.promises.readFile(file), { headers: { "content-type": tipo } });
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1100,
    height: 820,
    minWidth: 380,
    backgroundColor: "#0f130f",
    autoHideMenuBar: true,
    title: "Os Mamutes",
    webPreferences: { contextIsolation: true, nodeIntegration: false },
  });

  // Links de fora (YouTube, WhatsApp, Pix) abrem no navegador do computador,
  // não dentro da janela do app.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (!url.startsWith(`${SCHEME}://`)) void shell.openExternal(url);
    return { action: "deny" };
  });
  win.webContents.on("will-navigate", (event, url) => {
    if (!url.startsWith(`${SCHEME}://`)) {
      event.preventDefault();
      void shell.openExternal(url);
    }
  });

  void win.loadURL(HOME);
  return win;
}

app.whenReady().then(() => {
  protocol.handle(SCHEME, (request) => responder(new URL(request.url).pathname));
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
