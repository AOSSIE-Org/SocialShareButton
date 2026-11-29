import { onMount, onCleanup, createEffect, createSignal } from "solid-js";

/**
 * Solid.js wrapper for SocialShareButton.
 *
 * Mirrors the React wrapper (social-share-button-react.jsx) using Solid.js
 * primitives: onMount / onCleanup for lifecycle and createEffect for reactive
 * prop updates.
 *
 * SSR Safety
 * ----------
 * SolidStart pre-renders on the server, so all browser-API access is guarded
 * with `typeof window !== 'undefined'` inside onMount (which only runs on the
 * client).
 *
 * Usage
 * -----
 * import SocialShareButton from './social-share-button-solid';
 *
 * <SocialShareButton
 *   url="https://your-website.com"
 *   title="Check this out!"
 *   description="An amazing website"
 *   theme="dark"
 *   buttonText="Share"
 * />
 */
export default function SocialShareButton(props) {
  let container;
  let instance;
  let previousRenderKey;
  const [libraryReady, setLibraryReady] = createSignal(false);

  const defaultPlatforms = ["whatsapp", "facebook", "twitter", "linkedin", "telegram", "reddit"];

  /**
   * Builds the options object for SocialShareButton, applying defaults.
   * @returns {Object} Options to pass to the SocialShareButton constructor or updateOptions
   */
  const buildOptions = () => ({
    container,
    url: props.url ?? "",
    title: props.title ?? "",
    description: props.description ?? "",
    hashtags: props.hashtags ?? [],
    via: props.via ?? "",
    platforms: props.platforms ?? defaultPlatforms,
    theme: props.theme ?? "dark",
    buttonText: props.buttonText ?? "Share",
    labels: props.labels,
    customClass: props.customClass ?? "",
    buttonColor: props.buttonColor ?? "",
    buttonHoverColor: props.buttonHoverColor ?? "",
    onShare: props.onShare ?? null,
    onCopy: props.onCopy ?? null,
    showButton: props.showButton ?? true,
    buttonStyle: props.buttonStyle ?? "default",
    modalPosition: props.modalPosition ?? "center",
  });

  onMount(() => {
    // Guard: only run in the browser (SolidStart SSR safety).
    // If the CDN script has not yet executed, retry on a short interval
    // until window.SocialShareButton becomes available.
    if (typeof window === "undefined") return;

    if (window.SocialShareButton) {
      setLibraryReady(true);
      return;
    }

    // CDN not yet loaded — poll until it is, then initialise
    let retries = 0;
    const maxRetries = 100; // Stop after 5 seconds (100 * 50ms)

    const intervalId = setInterval(() => {
      if (window.SocialShareButton) {
        clearInterval(intervalId);
        setLibraryReady(true);
      } else if (retries >= maxRetries) {
        clearInterval(intervalId);
        console.warn("SocialShareButton: Failed to load from CDN after 5 seconds.");
      }
      retries++;
    }, 50);

    // Safety: stop polling on cleanup if it never loaded
    onCleanup(() => clearInterval(intervalId));
  });

  createEffect(() => {
    if (!libraryReady()) return;

    const options = buildOptions();
    const renderKey = JSON.stringify([
      options.platforms,
      options.theme,
      options.buttonText,
      options.customClass,
      options.showButton,
      options.buttonStyle,
      options.modalPosition,
      Boolean(options.url),
      Boolean(options.title),
      Boolean(options.labels),
    ]);

    // The core renders its structure on construction. Recreate it also when
    // a prop switches back to automatic URL/title or default labels.
    if (!instance || previousRenderKey !== renderKey) {
      instance?.destroy();
      instance = new window.SocialShareButton(options);
      previousRenderKey = renderKey;
      return;
    }

    const { container: _, url, title, ...updates } = options;
    if (url) updates.url = url;
    if (title) updates.title = title;
    instance.updateOptions(updates);
  });

  // Clean up the instance and its DOM nodes on component removal
  onCleanup(() => {
    instance?.destroy();
  });

  // The vanilla library mounts inside this <div>
  return <div ref={container}></div>;
}
