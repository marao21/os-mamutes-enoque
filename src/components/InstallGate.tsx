import { useEffect, useState, type ReactNode } from "react";
import {
  Check,
  Compass,
  Copy,
  Download,
  ExternalLink,
  Menu,
  MoreHorizontal,
  MoreVertical,
  PlusSquare,
  Share,
} from "lucide-react";
import {
  androidChromeIntent,
  currentInstallPlatform,
  isIOSDevice,
  useInstallPrompt,
  type InstallPlatform,
} from "@/lib/install";

/** On phones the app is used installed; this screen explains how for each browser. */
export function InstallGate({ children }: { children: ReactNode }) {
  const [platform, setPlatform] = useState<InstallPlatform | null>(null);
  const install = useInstallPrompt();

  useEffect(() => {
    setPlatform(currentInstallPlatform());
    const onInstalled = () => setPlatform("installed");
    window.addEventListener("appinstalled", onInstalled);
    return () => window.removeEventListener("appinstalled", onInstalled);
  }, []);

  if (platform === null || platform === "installed" || platform === "desktop")
    return <>{children}</>;

  return (
    <div className="fixed inset-0 z-[100] overflow-y-auto bg-background">
      <div className="mx-auto flex min-h-full max-w-sm flex-col items-center justify-center gap-6 px-6 py-10 text-center">
        <img
          src="/mamutes-logo-transparent-256.png"
          alt="Logotipo dos Mamutes"
          className="h-36 w-36 object-contain"
        />
        <div>
          <h1 className="font-display text-4xl uppercase tracking-wide text-foreground">
            Os Mamutes
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {platform === "in-app"
              ? "Para instalar o app, abra este link no navegador do celular."
              : "Instale o app no seu celular para continuar. É grátis e leva poucos segundos."}
          </p>
        </div>

        {install.available && platform !== "in-app" && (
          <button
            onClick={() => void install.prompt()}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-6 py-4 text-lg font-bold text-primary-foreground shadow-lg"
          >
            <Download className="h-6 w-6" /> Instalar o app Os Mamutes
          </button>
        )}

        <Steps platform={platform} hasPrompt={install.available} />
      </div>
    </div>
  );
}

function Step({ n, children }: { n: number; children: ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
        {n}
      </span>
      <span className="min-w-0 flex-1 leading-6">{children}</span>
    </li>
  );
}

const icon = "mx-0.5 inline h-4 w-4 align-[-2px]";
const box =
  "w-full rounded-xl border border-border bg-card p-4 text-left text-sm text-card-foreground";
const boxTitle = "mb-3 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground";

function Steps({ platform, hasPrompt }: { platform: InstallPlatform; hasPrompt: boolean }) {
  if (platform === "in-app") return <InAppSteps />;

  return (
    <div className={box}>
      <p className={boxTitle}>{hasPrompt ? "Ou instale pelo menu" : "Como instalar"}</p>
      <ol className="space-y-3">
        {platform === "ios-safari" && (
          <>
            <Step n={1}>
              Toque em <Share className={icon} /> <b>Compartilhar</b>, na barra de baixo do Safari
              (no iPad, em cima).
            </Step>
            <Step n={2}>
              Role e toque em <PlusSquare className={icon} /> <b>Adicionar à Tela de Início</b>.
            </Step>
            <Step n={3}>
              Toque em <b>Adicionar</b> e abra o app pelo ícone dos Mamutes.
            </Step>
          </>
        )}
        {platform === "ios-other" && (
          <>
            <Step n={1}>
              Toque em <Share className={icon} /> <b>Compartilhar</b> (no Chrome, fica na barra de
              endereço ou no menu <MoreHorizontal className={icon} />
              ).
            </Step>
            <Step n={2}>
              Toque em <PlusSquare className={icon} /> <b>Adicionar à Tela de Início</b>.
            </Step>
            <Step n={3}>
              Não aparece essa opção? Abra este endereço no <b>Safari</b> e siga os mesmos passos.
            </Step>
          </>
        )}
        {platform === "android-samsung" && (
          <>
            <Step n={1}>
              Toque no menu <Menu className={icon} /> (embaixo, à direita).
            </Step>
            <Step n={2}>
              Toque em <b>Adicionar página a</b> e depois em <b>Tela inicial</b>.
            </Step>
            <Step n={3}>Abra o app pelo ícone dos Mamutes.</Step>
          </>
        )}
        {platform === "android-firefox" && (
          <>
            <Step n={1}>
              Toque no menu <MoreVertical className={icon} /> do Firefox.
            </Step>
            <Step n={2}>
              Toque em <b>Instalar</b> ou <b>Adicionar à tela inicial</b>.
            </Step>
            <Step n={3}>Abra o app pelo ícone dos Mamutes.</Step>
          </>
        )}
        {platform === "android" && (
          <>
            <Step n={1}>
              Toque no menu <MoreVertical className={icon} /> do navegador (em cima, à direita).
            </Step>
            <Step n={2}>
              Toque em <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.
            </Step>
            <Step n={3}>Abra o app pelo ícone dos Mamutes.</Step>
          </>
        )}
      </ol>
    </div>
  );
}

function InAppSteps() {
  const [copied, setCopied] = useState(false);
  const ios = isIOSDevice(navigator);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
    } catch {
      window.prompt("Copie o endereço:", window.location.href);
    }
  };
  return (
    <>
      {!ios && (
        <a
          href={androidChromeIntent(window.location.href)}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-6 py-4 text-lg font-bold text-primary-foreground shadow-lg"
        >
          <ExternalLink className="h-6 w-6" /> Abrir no Chrome
        </a>
      )}
      <div className={box}>
        <p className={boxTitle}>Este link abriu dentro do WhatsApp, Instagram ou outro app</p>
        <ol className="space-y-3">
          {ios ? (
            <>
              <Step n={1}>
                Toque em <MoreHorizontal className={icon} /> ou <Compass className={icon} /> no
                canto da tela.
              </Step>
              <Step n={2}>
                Escolha <b>Abrir no Safari</b> (ou <b>Abrir no navegador</b>).
              </Step>
              <Step n={3}>No Safari, siga as instruções para instalar.</Step>
            </>
          ) : (
            <>
              <Step n={1}>
                Toque no menu <MoreVertical className={icon} /> no canto de cima.
              </Step>
              <Step n={2}>
                Escolha <b>Abrir no Chrome</b> (ou <b>Abrir no navegador</b>).
              </Step>
              <Step n={3}>No navegador, siga as instruções para instalar.</Step>
            </>
          )}
        </ol>
        <button
          type="button"
          onClick={() => void copy()}
          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-semibold text-foreground"
        >
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copied ? "Link copiado: cole no navegador" : "Copiar link para colar no navegador"}
        </button>
      </div>
    </>
  );
}
