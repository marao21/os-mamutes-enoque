# Site para instalar no celular (PWA)

Para alguém instalar o app pelo navegador, é preciso **um endereço na internet**:
o link é o site. Não existe jeito de ter link sem hospedar — o que existe é
hospedar de graça, fora da Vercel, em dois minutos e sem cartão.

Quem não quiser depender de link nenhum já tem o caminho pronto: o **APK**
(Android) e o **.zip do Windows**, que trazem tudo dentro e não dependem de
servidor. O site só é indispensável para **iPhone**, onde não dá para instalar
um APK.

## Como gerar o site

```sh
npm install
npm run build:site
```

Sai tudo em `.output/public/`: `index.html`, o service worker (`sw.js`), as
traduções da Bíblia, os hinos e um `_redirects`, que faz qualquer rota
(`/biblia`, `/hinos`) devolver a tela inicial para o app navegar sozinho.

## Onde hospedar de graça

**Cloudflare Pages** (recomendado) — não precisa de GitHub nem de linha de
comando:

1. Criar conta em [pages.cloudflare.com](https://pages.cloudflare.com).
2. *Create a project* → *Upload assets*, dar um nome (vira o endereço) e
   arrastar a pasta `.output/public` (ou o `.zip` dela).
3. Pronto: sai um endereço `https://<nome>.pages.dev`, com HTTPS, que é o que o
   celular precisa para instalar.

**Netlify Drop** ([app.netlify.com/drop](https://app.netlify.com/drop)) funciona
igual, arrastando a pasta, e dá um `https://<nome>.netlify.app`.

Nos dois dá para ligar depois um domínio próprio (por exemplo
`app.igrejabatistabelem.com.br`), se a igreja tiver um.

A cada mudança no app é só gerar de novo e subir a pasta por cima.

## Como a pessoa instala

- **Android (Chrome):** abrir o link → menu ⋮ → *Instalar app*. O próprio app
  mostra esse passo a passo quando é aberto pelo navegador no celular.
- **iPhone (Safari, e só Safari):** abrir o link → botão Compartilhar →
  *Adicionar à Tela de Início*.

Depois de instalado ele abre em tela cheia, com o ícone do brasão, e funciona
sem internet: na tela Bíblia, tocar na tradução desejada e confirmar o download
dos capítulos, como descrito em `OFFLINE-ANDROID-PROMPT.md`.

## O que continua precisando de servidor

As mesmas duas telas do painel de sempre (Cadastros e Novo administrador): elas
usam função de servidor, que uma hospedagem de arquivos estáticos não roda. Todo
o resto fala direto com o Supabase e funciona normalmente.
