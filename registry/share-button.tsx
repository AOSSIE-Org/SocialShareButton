"use client";

import * as React from "react";
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore Versions up to 1.2.0 have no type declarations
import SocialShareButton from "@aossie-org/social-share-button";
import "@aossie-org/social-share-button/src/social-share-button.css";

import { Button } from "@/registry/default/ui/button";

type SharePlatform =
  | "whatsapp"
  | "facebook"
  | "twitter"
  | "linkedin"
  | "telegram"
  | "reddit"
  | "pinterest"
  | "discord"
  | "email";

/** See https://github.com/AOSSIE-Org/SocialShareButton#configuration for every option. */
export interface ShareOptions {
  /** Link to share. Defaults to the current page. */
  url?: string;
  /** Defaults to the title of the current page. */
  title?: string;
  description?: string;
  /** Without the "#". */
  hashtags?: string[];
  /** Your X username, without the "@". */
  via?: string;
  /** Defaults to every platform except email. */
  platforms?: SharePlatform[];
  /** Defaults to the theme of the page: dark when <html> has the "dark" class. */
  theme?: "dark" | "light";
  modalPosition?: "center" | "bottom";
  /** Translations of the dialog. Missing ones stay in English. */
  labels?: Partial<
    Record<"share" | "close" | "copy" | "copied" | "copyFailed" | "urlLabel", string>
  >;
  onShare?: (platform: SharePlatform, url: string) => void;
  onCopy?: (url: string) => void;
}

export interface ShareButtonProps extends Omit<React.ComponentProps<typeof Button>, "onClick"> {
  share?: ShareOptions;
}

interface ShareDialog {
  openModal(): void;
  destroy(): void;
}

export function ShareButton({ share, children, ...props }: ShareButtonProps) {
  const dialog = React.useRef<ShareDialog | null>(null);

  React.useEffect(() => () => dialog.current?.destroy(), []);

  function openDialog(event: { currentTarget: Element }) {
    const pageTheme = document.documentElement.classList.contains("dark") ? "dark" : "light";
    // A new dialog for each click, because an existing one cannot change its theme or platforms
    dialog.current?.destroy();
    const newDialog: ShareDialog = new SocialShareButton({
      ...share,
      theme: share?.theme ?? pageTheme,
      container: event.currentTarget,
      showButton: false,
    });
    newDialog.openModal();
    dialog.current = newDialog;
  }

  return (
    <Button type="button" {...props} onClick={openDialog}>
      {children ?? (
        <>
          <svg
            viewBox="0 0 24 24"
            width="16"
            height="16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <circle cx="18" cy="5" r="3" />
            <circle cx="6" cy="12" r="3" />
            <circle cx="18" cy="19" r="3" />
            <path d="M8.6 10.5l6.8-4M8.6 13.5l6.8 4" />
          </svg>
          Share
        </>
      )}
    </Button>
  );
}
