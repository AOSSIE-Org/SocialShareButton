/**
 * Types shared by every entry point of SocialShareButton. This file has no runtime counterpart:
 * import the types from "@aossie-org/social-share-button".
 * @license MIT
 */

export type SocialSharePlatform =
  | "whatsapp"
  | "facebook"
  | "twitter"
  | "linkedin"
  | "telegram"
  | "reddit"
  | "pinterest"
  | "discord"
  | "email"
  /** Needs the extension "@aossie-org/social-share-button/qr" */
  | "qrcode";

export type SocialShareTheme = "dark" | "light";

export type SocialShareButtonStyle = "default" | "primary" | "compact" | "icon-only";

export type SocialShareModalPosition = "center" | "bottom";

export type SocialShareModalStyle = "default" | "preview";

/** Translated text. Anything left out stays in English. */
export interface SocialShareLabels {
  /** Title of the dialog. Default: "Share" */
  share?: string;
  /** Close button, for screen readers. Default: "Close" */
  close?: string;
  /** Copy button. Default: "Copy", or "Copy link" in the preview dialog */
  copy?: string;
  /** Copy button after copying. Default: "Copied!" */
  copied?: string;
  /** Copy button if copying fails. Default: "Failed" */
  copyFailed?: string;
  /** Link field, for screen readers. Default: "URL to share" */
  urlLabel?: string;
  /** Above the link in the preview dialog. Default: "Share this link" */
  linkTitle?: string;
  /** QR code platform. Default: "QR Code" */
  qrcode?: string;
  /** Title of the QR code panel. Default: "Scan QR Code" */
  qrScanTitle?: string;
  /** Download button of the QR code panel. Default: "Download QR" */
  qrDownload?: string;
}

/** What the preview dialog shows (`modalStyle: "preview"`). */
export interface SocialSharePreview {
  /** Element on the page, or its CSS selector. It is copied each time the dialog opens. */
  element?: string | Element;
  /** Plain text, used if there is no `element` */
  text?: string;
  /** Address of the image at the top. "" hides the page's image. */
  image?: string;
}

export interface SocialShareAnalyticsPayload {
  /** Version of this payload's format, such as "1.0" */
  version: string;
  /** Always "social-share-button" */
  source: string;
  eventName:
    | "social_share_popup_open"
    | "social_share_popup_close"
    | "social_share_click"
    | "social_share_success"
    | "social_share_copy"
    | "social_share_error";
  interactionType: "share" | "copy" | "popup_open" | "popup_close" | "error";
  /** `null` for events that are not about one platform */
  platform: string | null;
  /** The shared link */
  url: string;
  /** The shared title */
  title: string;
  /** Milliseconds since 1970 */
  timestamp: number;
  /** The `componentId` option */
  componentId: string | null;
  /** Only on "social_share_error" events */
  errorMessage?: string;
}

/** Anything with a `track` method can be used in `analyticsPlugins`. */
export interface SocialShareAnalyticsTracker {
  track(payload: SocialShareAnalyticsPayload): void;
}

/** Written as a method, so that a handler for only the platforms you use is accepted too. */
type ShareHandler = {
  handler(platform: SocialSharePlatform, url: string): void;
}["handler"];

export interface SocialShareButtonOptions {
  /** Where to add the button: an element or its CSS selector */
  container?: string | Element | null;

  /** Link to share. Default: the URL of the current page */
  url?: string | undefined;
  /** Headline. Default: the title of the current page */
  title?: string | undefined;
  /** Text after the headline */
  description?: string;
  /** Hashtags without the "#" */
  hashtags?: readonly string[];
  /** Your X username, without the "@" */
  via?: string;
  /**
   * Replaces the default share text, which is the title, description and hashtags. Use an object
   * for a different text on each platform. The link is always added.
   */
  message?: string | Partial<Record<SocialSharePlatform, string>> | undefined;
  /** Which platforms to show, in any order. Default: all but "email" and "qrcode" */
  platforms?: readonly SocialSharePlatform[];

  /** Default: "default" */
  buttonStyle?: SocialShareButtonStyle;
  /** Text on the button. Default: "Share" */
  buttonText?: string;
  /** Background color, such as "#16a34a" */
  buttonColor?: string;
  /** Background color on hover */
  buttonHoverColor?: string;
  /** Extra CSS class for the button */
  customClass?: string;
  /** Theme of the share dialog. Default: "dark" */
  theme?: SocialShareTheme;
  /** Where the dialog opens. Default: "center" */
  modalPosition?: SocialShareModalPosition;
  /** Design of the dialog. Default: "default" */
  modalStyle?: SocialShareModalStyle;
  /** What the preview dialog shows. Default: the title, description and image of the page */
  preview?: SocialSharePreview | undefined;
  /** Translated text */
  labels?: SocialShareLabels | undefined;
  /** `false` adds no button: open the dialog from your own with `openModal()`. Default: `true` */
  showButton?: boolean;

  /** Called when a visitor picks a platform */
  onShare?: ShareHandler | null;
  /** Called when a visitor copies the link */
  onCopy?: ((url: string) => void) | null;

  /** `false` turns off all events. Default: `true` */
  analytics?: boolean;
  /** Called with every event */
  onAnalytics?: ((payload: SocialShareAnalyticsPayload) => void) | null;
  /** Adapters, such as those in "@aossie-org/social-share-button/analytics" */
  analyticsPlugins?: readonly SocialShareAnalyticsTracker[];
  /** Name that tells several buttons apart */
  componentId?: string | null;
  /** Logs every event to the browser console. Default: `false` */
  debug?: boolean;
}

/** The event starts at the container and bubbles, so listen on the document or on an element. */
declare global {
  interface GlobalEventHandlersEventMap {
    "social-share": CustomEvent<SocialShareAnalyticsPayload>;
  }
}
