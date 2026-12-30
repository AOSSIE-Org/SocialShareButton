/** React bindings for the SocialShareButton library. Import only from Client Components. */
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import type { ButtonStyle, ModalStyle, PlatformId } from "./platforms";

/** Text of the share dialog. The library also has labels for its QR code extension, which this site does not load. */
export type ShareLabels = Record<"share" | "close" | "copy" | "copied" | "copyFailed" | "urlLabel" | "linkTitle", string>;

/** Subset of the library's options used by this site (see repository README for all options). */
export interface SocialShareButtonOptions {
  container: string | HTMLElement;
  url?: string;
  title?: string;
  description?: string;
  hashtags?: string[];
  via?: string;
  platforms?: PlatformId[];
  theme?: "dark" | "light";
  buttonText?: string;
  labels?: ShareLabels;
  buttonStyle?: ButtonStyle;
  modalStyle?: ModalStyle;
  buttonColor?: string;
  buttonHoverColor?: string;
  showButton?: boolean;
}

export interface SocialShareButtonInstance {
  openModal(): void;
  closeModal(): void;
  destroy(): void;
  updateOptions(options: Partial<SocialShareButtonOptions>): void;
}

type SocialShareButtonConstructor = new (
  options: SocialShareButtonOptions
) => SocialShareButtonInstance;

declare global {
  interface Window {
    SocialShareButton?: SocialShareButtonConstructor;
  }
}

/** Resolves once the library script (loaded in the root layout) has defined window.SocialShareButton. */
export function useLibraryReady() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (window.SocialShareButton) {
      const frame = requestAnimationFrame(() => setReady(true));
      return () => cancelAnimationFrame(frame);
    }
    const interval = window.setInterval(() => {
      if (window.SocialShareButton) {
        window.clearInterval(interval);
        setReady(true);
      }
    }, 50);
    return () => window.clearInterval(interval);
  }, []);

  return ready;
}

/** The share dialog's text in the page's language, because the library's own defaults are English. */
export function useShareLabels(modalStyle: ModalStyle): ShareLabels {
  const t = useTranslations("ShareDialog");
  return useMemo(
    () => ({
      share: t("share"),
      close: t("close"),
      copy: modalStyle === "preview" ? t("copyLink") : t("copy"),
      copied: t("copied"),
      copyFailed: t("copyFailed"),
      urlLabel: t("urlLabel"),
      linkTitle: t("linkTitle"),
    }),
    [t, modalStyle]
  );
}

/**
 * Mounts a SocialShareButton into `containerRef` and rebuilds it whenever `options` change.
 * The library's updateOptions() does not re-render theme, style or platforms, so a
 * destroy + recreate cycle is the reliable way to reflect every option.
 * `options` must be referentially stable (memoize it) to avoid needless rebuilds.
 */
export function useSocialShareButton(
  options: Omit<SocialShareButtonOptions, "container"> | null
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const instanceRef = useRef<SocialShareButtonInstance | null>(null);
  const ready = useLibraryReady();

  useEffect(() => {
    const container = containerRef.current;
    if (!ready || !options || !container || !window.SocialShareButton) return;

    const instance = new window.SocialShareButton({ ...options, container });
    instanceRef.current = instance;
    return () => {
      instance.destroy();
      if (instanceRef.current === instance) instanceRef.current = null;
    };
  }, [ready, options]);

  return { containerRef, instanceRef, ready };
}
