/**
 * Types of social-share-button.js, for `require()` and the src/ path.
 * social-share-button.d.mts has the types for `import`.
 * @license MIT
 */
import type {
  SocialShareAnalyticsPayload,
  SocialShareAnalyticsTracker,
  SocialShareButtonOptions,
  SocialShareButtonStyle,
  SocialShareLabels,
  SocialShareModalPosition,
  SocialShareModalStyle,
  SocialSharePlatform,
  SocialSharePreview,
  SocialShareTheme,
} from "./social-share-types.js";

declare class SocialShareButton {
  /** Returns the existing instance if `container` already has a share button. */
  constructor(options?: SocialShareButtonOptions);

  /** Opens the share dialog. */
  openModal(): void;
  /** Closes the share dialog. */
  closeModal(): void;
  /**
   * Changes options such as `url` and `title`. To change `theme`, `buttonStyle`, `modalStyle`
   * or `platforms`, destroy the button and create a new one.
   */
  updateOptions(options: SocialShareButtonOptions): void;
  /** Removes the button, the dialog and their event listeners. */
  destroy(): void;

  /** Shares on one platform, as if the visitor had picked it in the dialog. */
  share(platform: SocialSharePlatform): void;
  /** Copies the link, as if the visitor had pressed the copy button in the dialog. */
  copyLink(): void;
  /** The link that opens a platform with the content filled in. "" if the platform has none. */
  getShareURL(platform: SocialSharePlatform): string;

  /** Every live button. */
  static instances: Set<SocialShareButton>;
  /** Shares the current page again on every button without its own `url` or `title`. */
  static updateCurrentPage(): void;
}

declare namespace SocialShareButton {
  export {
    SocialShareAnalyticsPayload,
    SocialShareAnalyticsTracker,
    SocialShareButtonOptions,
    SocialShareButtonStyle,
    SocialShareLabels,
    SocialShareModalPosition,
    SocialShareModalStyle,
    SocialSharePlatform,
    SocialSharePreview,
    SocialShareTheme,
  };
}

export = SocialShareButton;
