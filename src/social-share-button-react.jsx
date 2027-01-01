import { useEffect, useRef } from "react";

/**
 * SocialShareButton React Wrapper
 *
 * Provides a React functional component that wraps the core SocialShareButton
 * vanilla JS library. Handles lifecycle, dynamic updates, and provides
 * sensible defaults for all sharing options.
 */
export const SocialShareButton = ({
  url,
  title,
  description = "",
  hashtags = [],
  via = "",
  message, // Replaces the default share text: a string, or one per platform, e.g. { email: "..." }
  platforms = [
    "whatsapp",
    "facebook",
    "twitter",
    "linkedin",
    "telegram",
    "reddit",
    "pinterest",
    "discord",
  ],
  theme = "dark",
  buttonText = "Share",
  labels, // Translated UI text, e.g. { share, close, copy, copied, copyFailed, urlLabel }
  customClass = "",
  buttonColor = "",
  buttonHoverColor = "",
  onShare = null,
  onCopy = null,
  buttonStyle = "default",
  modalPosition = "center",
  modalStyle = "default", // "preview" shows what is being shared above the share buttons
  preview, // Preview content: { text, image, element }

  // Analytics: library emits events but never collects data
  analytics = true,
  onAnalytics = null, // Event callback
  analyticsPlugins = [], // Event adapters (see social-share-analytics.js)
  componentId = null, // Instance identifier
  debug = false, // Log events to console during development
}) => {
  // DOM reference for the injection target
  const containerRef = useRef(null);

  // Reference to the vanilla JS class instance
  const shareButtonRef = useRef(null);

  // Current page values. They only re-run the update effect after a navigation; when url/title
  // are unset the library gets undefined, so it shares the current page and follows route changes.
  const currentUrl = url || (typeof window !== "undefined" ? window.location.href : "");
  const currentTitle = title || (typeof document !== "undefined" ? document.title : "");

  // The core builds platform buttons only at initialization. Compare ordered
  // values so equivalent arrays keep the existing instance and open popup.
  const platformsDep = JSON.stringify(platforms);

  /**
   * Initialization Effect
   *
   * Sets up the vanilla JS component once the React component mounts.
   * Includes a safe check for the global SocialShareButton class.
   */
  useEffect(() => {
    if (containerRef.current && !shareButtonRef.current) {
      if (typeof window !== "undefined" && window.SocialShareButton) {
        shareButtonRef.current = new window.SocialShareButton({
          container: containerRef.current,
          url: url || undefined,
          title: title || undefined,
          description,
          hashtags,
          via,
          message,
          platforms,
          theme,
          buttonText,
          labels,
          customClass,
          buttonColor,
          buttonHoverColor,
          onShare,
          onCopy,
          buttonStyle,
          modalPosition,
          modalStyle,
          preview,
          analytics,
          onAnalytics,
          analyticsPlugins,
          componentId,
          debug,
        });
      }
    }

    return () => {
      if (shareButtonRef.current) {
        shareButtonRef.current.destroy();
        shareButtonRef.current = null;
      }
    };
  }, [platformsDep]);

  /**
   * Update Effect
   *
   * Synchronizes React prop changes with the underlying vanilla JS instance
   * without re-mounting the entire component.
   */

  useEffect(() => {
    if (shareButtonRef.current) {
      // Use the library's built-in update method
      shareButtonRef.current.updateOptions({
        url: url || undefined,
        title: title || undefined,
        description,
        hashtags,
        via,
        message,
        platforms,
        theme,
        buttonText,
        labels,
        customClass,
        buttonColor,
        buttonHoverColor,
        onShare,
        onCopy,
        buttonStyle,
        modalPosition,
        modalStyle,
        preview,
        analytics,
        onAnalytics,
        analyticsPlugins,
        componentId,
        debug,
      });
    }
  }, [
    url,
    title,
    currentUrl,
    currentTitle,
    description,
    hashtags,
    via,
    message,
    platforms,
    theme,
    buttonText,
    labels,
    customClass,
    buttonColor,
    buttonHoverColor,
    onShare,
    onCopy,
    buttonStyle,
    modalPosition,
    modalStyle,
    preview,
    analytics,
    onAnalytics,
    analyticsPlugins,
    componentId,
    debug,
  ]);
  // Provide the mount point for the vanilla JS logic
  return <div ref={containerRef}></div>;
};

export default SocialShareButton;
