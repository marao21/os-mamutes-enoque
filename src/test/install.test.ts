import { describe, expect, it } from "vitest";
import { androidChromeIntent, detectInstallPlatform } from "@/lib/install";

const UA = {
  iphoneSafari:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
  iphoneChrome:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/130.0.6723.90 Mobile/15E148 Safari/604.1",
  iphoneInstagram:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 350.0.0.0 (iPhone15,2; iOS 18_0; pt_BR)",
  ipadDesktopMode:
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15",
  androidChrome:
    "Mozilla/5.0 (Linux; Android 14; SM-A546E) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36",
  androidSamsung:
    "Mozilla/5.0 (Linux; Android 14; SM-A546E) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/26.0 Chrome/122.0.0.0 Mobile Safari/537.36",
  androidFirefox: "Mozilla/5.0 (Android 14; Mobile; rv:131.0) Gecko/131.0 Firefox/131.0",
  androidWhatsAppWebView:
    "Mozilla/5.0 (Linux; Android 14; SM-A546E; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/130.0.0.0 Mobile Safari/537.36",
  androidFacebook:
    "Mozilla/5.0 (Linux; Android 14; moto g54) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/480.0.0.0;]",
  windowsChrome:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36",
  macSafari:
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15",
};

const detect = (userAgent: string, extra: { platform?: string; maxTouchPoints?: number } = {}) =>
  detectInstallPlatform({ userAgent, ...extra }, false);

describe("install instructions per device", () => {
  it("recognises each phone browser", () => {
    expect(detect(UA.iphoneSafari)).toBe("ios-safari");
    expect(detect(UA.iphoneChrome)).toBe("ios-other");
    expect(detect(UA.ipadDesktopMode, { platform: "MacIntel", maxTouchPoints: 5 })).toBe(
      "ios-safari",
    );
    expect(detect(UA.androidChrome)).toBe("android");
    expect(detect(UA.androidSamsung)).toBe("android-samsung");
    expect(detect(UA.androidFirefox)).toBe("android-firefox");
  });

  it("asks to open links from WhatsApp, Instagram and Facebook in the browser", () => {
    expect(detect(UA.iphoneInstagram)).toBe("in-app");
    expect(detect(UA.androidWhatsAppWebView)).toBe("in-app");
    expect(detect(UA.androidFacebook)).toBe("in-app");
  });

  it("does not block computers or the installed app", () => {
    expect(detect(UA.windowsChrome)).toBe("desktop");
    expect(detect(UA.macSafari, { platform: "MacIntel", maxTouchPoints: 0 })).toBe("desktop");
    expect(detectInstallPlatform({ userAgent: UA.iphoneSafari }, true)).toBe("installed");
    expect(detectInstallPlatform({ userAgent: UA.iphoneSafari, standalone: true }, false)).toBe(
      "installed",
    );
  });

  it("never asks to install inside the app from the store", () => {
    // A WebView do app traz "; wv)" no user agent, que fora dele significa
    // "navegador de dentro do WhatsApp": no app instalado isso não vale.
    expect(detectInstallPlatform({ userAgent: UA.androidWhatsAppWebView }, false, true)).toBe(
      "installed",
    );
    expect(detectInstallPlatform({ userAgent: UA.androidChrome }, false, true)).toBe("installed");
  });

  it("builds a link that opens the page in Chrome on Android", () => {
    expect(androidChromeIntent("https://os-mamutes.vercel.app/hinos?h=cantor")).toBe(
      "intent://os-mamutes.vercel.app/hinos?h=cantor#Intent;scheme=https;package=com.android.chrome;end",
    );
  });
});
