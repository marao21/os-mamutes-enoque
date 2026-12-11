# App nativo (Android) — Os Mamutes

O app instalado roda **sem passar por nenhum servidor nosso**: a casca do site, a
Bíblia inteira (8 traduções), os hinos, os ícones e os áudios viajam dentro do
próprio APK. Em uso, o aparelho fala direto com o Supabase para pegar avisos,
devocionais, páginas e o progresso de cada um. Não existe mais `server.url`
apontando para a Vercel.

Isso é feito com [Capacitor](https://capacitorjs.com): o mesmo código do site,
empacotado como app Android de verdade (APK para testar, AAB para a Play Store).

## Como gerar o APK de teste

Precisa de Node 20+ e do Android Studio instalado (ele traz o Java e o SDK).

```sh
npm install
npm run build:app          # build estático, em modo SPA, sem servidor
npx cap sync android       # copia o build para dentro do projeto Android
```

Depois, dentro de `android/`:

```sh
./gradlew assembleDebug
```

O arquivo sai em `android/app/build/outputs/apk/debug/app-debug.apk`. Pode
mandar por WhatsApp ou Drive: no celular, abra o arquivo e aceite instalar de
fonte desconhecida. Esse APK é só para testar — serve para a liderança conferir
antes de publicar.

Se o Gradle não achar o Java ou o SDK, aponte as duas variáveis para o que o
Android Studio instalou (no Windows):

```sh
JAVA_HOME="C:\Program Files\Android\Android Studio\jbr"
ANDROID_HOME="C:\Users\<voce>\AppData\Local\Android\Sdk"
```

Dá para abrir tudo no Android Studio com `npx cap open android` e usar o botão
de rodar, inclusive num celular ligado por cabo.

## Ícone e tela de abertura

As imagens de origem ficam em `assets/` (ícone 1024×1024 e splash 2732×2732,
geradas a partir de `public/icon-512-v2.png` e do logo). Para regerar tudo:

```sh
npx capacitor-assets generate --android
```

## Como publicar na Play Store

1. Crie a chave de assinatura **uma vez** e guarde em lugar seguro, fora do
   repositório (se ela for perdida, não dá para atualizar o app nunca mais):

   ```sh
   keytool -genkey -v -keystore os-mamutes.jks -alias os-mamutes \
     -keyalg RSA -keysize 2048 -validity 10000
   ```

2. Crie `android/key.properties` (já está no `.gitignore`) com o caminho da
   chave, o alias e as senhas, e referencie esse arquivo no
   `android/app/build.gradle` na seção `signingConfigs`.

3. Gere o pacote de publicação:

   ```sh
   cd android && ./gradlew bundleRelease
   ```

   O arquivo sai em `android/app/build/outputs/bundle/release/app-release.aab`.

4. Na [Play Console](https://play.google.com/console) (conta de desenvolvedor,
   US$ 25 uma vez só), crie o app, envie o `.aab`, preencha ficha da loja,
   política de privacidade e o questionário de conteúdo. A primeira revisão
   costuma levar alguns dias.

A versão do app fica em `android/app/build.gradle` (`versionCode` e
`versionName`). Suba o `versionCode` a cada envio para a Play Store, senão ela
recusa o pacote. Versão atual: **1.1** (`versionCode` 2).

O identificador do app é **`br.com.osmamutes.app`** (em `capacitor.config.ts`).
Ele é definitivo: depois de publicado na Play Store não pode mudar, senão vira
outro app. Se quiser outro nome, troque antes da primeira publicação.

## O que muda dentro do app em relação ao site

- **Service worker desligado.** No site ele é o que faz o app funcionar offline;
  dentro do APK todos os arquivos já são locais, e um cache antigo deixaria o app
  preso numa versão anterior depois de atualizado.
- **Tela de "instale o app" não aparece.** O user agent da WebView do Android traz
  `; wv)`, que no site significa "abriu de dentro do WhatsApp"; no app isso é
  tratado como já instalado (`src/lib/native.ts`, `src/lib/install.ts`).
- **Botão voltar do Android** volta uma tela dentro do app e só fecha o app quando
  não há mais para onde voltar.
- **Duas partes do painel ainda precisam do site:** a lista de *Cadastros* e o
  formulário de *Novo administrador*. As duas usam função de servidor com a chave
  secreta do Supabase, que não existe no aparelho; no app elas mostram um aviso
  explicando isso. Todo o resto do painel (avisos, devocional, páginas, Pix,
  vídeos, galeria, lojinha, missões) funciona no app, porque fala direto com o
  Supabase. Para resolver de vez, essas duas funções precisam virar *Edge
  Functions* do Supabase.
- **Envio de mídia pelo painel** (`src/lib/media-upload.ts`) continua chamando o
  serviço "Meu Sistema" em `meu-sistema-iota.vercel.app`. É outro sistema, não o
  nosso site; se a ideia é não depender de nada na Vercel, esse envio precisa
  migrar para o Supabase Storage.
- **Leitura em voz alta:** a WebView do Android não empresta a voz do sistema para
  a tela do app (a API `speechSynthesis` não existe lá). Dentro do app a leitura é
  feita pela **voz de IA dos Mamutes**, que gera o áudio no próprio aparelho: ela
  vira a voz padrão, e a lista de "vozes do celular" não aparece. A voz (~60 MB)
  é baixada uma vez, com internet, e depois lê offline; os arquivos do motor da
  voz, que vêm de CDN, ficam guardados por um service worker só do app
  (`public/sw-app.js`), que não guarda nenhuma tela.
- **Alarme do Tempo com Deus:** o som e a vibração funcionam; a *notificação* do
  alarme usa a API de notificação da web, que a WebView do Android não
  implementa. Para ter notificação de verdade no app, entra o plugin
  `@capacitor/local-notifications`.

## iOS

O mesmo projeto gera o app de iPhone, mas exige um Mac:

```sh
npm i @capacitor/ios && npx cap add ios && npx cap sync ios
npx cap open ios   # abre no Xcode, onde se assina e envia para a App Store
```

Precisa de conta Apple Developer (US$ 99 por ano). Nada disso foi executado
ainda: no Windows não é possível.
