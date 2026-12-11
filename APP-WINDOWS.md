# Aplicativo de Windows — Os Mamutes

A mesma tela do app, numa janela do computador, **sem servidor nenhum**: os
arquivos saem de dentro do programa instalado e os dados vêm direto do Supabase,
igual ao celular. Feito com [Electron](https://electronjs.org), em `desktop/`.

## Como gerar o instalador

```sh
npm install
npm run build:windows      # build do app + cópia para desktop/web
cd desktop && npm install  # só na primeira vez (baixa o Electron, ~250 MB)
npm run dist
```

> **Antes de gerar o instalador, ligue o Modo de Desenvolvedor do Windows**
> (Configurações → Privacidade e segurança → Para desenvolvedores → Modo de
> desenvolvedor). Sem ele, o `electron-builder` não consegue descompactar as
> ferramentas de assinatura — elas trazem dois atalhos de macOS, e criar atalho
> simbólico no Windows exige essa permissão. O erro aparece como
> `Cannot create symbolic link ... libcrypto.dylib` e a geração para antes de
> escrever o `.exe`. O app em si não precisa disso: o que já está pronto é a
> pasta `desktop/dist/win-unpacked`, que roda direto.

Saem dois arquivos em `desktop/dist/`:

- **`Os Mamutes Setup <versão>.exe`** — instalador comum: cria atalho no menu
  Iniciar e na área de trabalho, e a pessoa escolhe a pasta.
- **`Os Mamutes <versão>.exe`** (portable) — abre direto, sem instalar. Bom para
  rodar de um pendrive.

Para testar sem gerar instalador: `cd desktop && npm start`.

## A pasta que já roda, sem instalador

`desktop/dist/win-unpacked/` é o aplicativo pronto: basta abrir
**`Os Mamutes.exe`** lá dentro. É essa pasta que foi compactada e entregue como
`Os-Mamutes-Windows.zip` (~126 MB): descompactar em qualquer lugar e abrir o
`.exe`. Dá para criar um atalho na área de trabalho pelo botão direito.

O ícone e o nome do programa são gravados no `.exe` pelo `rcedit`, que vem junto
com as ferramentas de assinatura. Se a geração parar no erro de atalho
simbólico acima, o `.exe` fica com o ícone padrão do Electron; é só ligar o Modo
de Desenvolvedor e gerar de novo.

## Como funciona por dentro

- `desktop/main.cjs` abre a janela e serve os arquivos de `desktop/web` por um
  esquema próprio, `app://mamutes/`. Não é `file://` porque o app usa caminhos
  que começam com `/` (`/assets`, `/bible`) e precisa de uma origem de verdade
  para guardar o login do Supabase entre uma abertura e outra.
- Cada arquivo vai com o seu tipo declarado; servir um módulo de JavaScript como
  página faz o Windows recusar a tela inteira.
- Rota que não é arquivo (`/biblia`, `/hinos`) cai no `index.html`, e o app
  resolve a navegação por conta própria.
- Links de fora (YouTube, WhatsApp, Pix) abrem no navegador do computador, não
  dentro da janela.

## Versão

A versão do app de Windows fica em `desktop/package.json`; a do Android, em
`android/app/build.gradle`. São contadas em separado — hoje o Windows está em
1.1 e o Android em 1.2.

## O que muda em relação ao celular

- **A tela "instale o app" não aparece** — no computador ela já era dispensada.
- **Leitura em voz alta:** o Windows empresta as vozes dele (aqui apareceram
  duas), e a voz de IA dos Mamutes também funciona. Os arquivos do motor da voz
  de IA vêm de CDN e, no Windows, não ficam guardados: a primeira leitura de cada
  abertura do programa precisa de internet.
- **As mesmas duas telas do painel** (Cadastros e Novo administrador) continuam
  precisando do site, porque usam função de servidor.
- O programa não é assinado digitalmente. O Windows vai mostrar um aviso de
  "aplicativo não reconhecido" na primeira execução: clicar em "Mais informações"
  e "Executar assim mesmo". Para tirar o aviso é preciso comprar um certificado
  de assinatura de código.
