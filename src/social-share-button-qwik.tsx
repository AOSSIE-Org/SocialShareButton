import { component$, useVisibleTask$, useSignal, type QRL } from '@builder.io/qwik';

interface Props {
  url?: string;
  title?: string;
  description?: string;
  hashtags?: string[];
  via?: string;
  /** Replaces the default share text: one string for every platform, or one per platform. */
  message?: string | Record<string, string>;
  platforms?: string[];
  theme?: 'dark' | 'light';
  buttonText?: string;
  /** Translated UI text; missing keys keep the English defaults. */
  labels?: Partial<Record<'share' | 'close' | 'copy' | 'copied' | 'copyFailed' | 'urlLabel' | 'linkTitle', string>>;
  customClass?: string;
  buttonStyle?: 'default' | 'primary' | 'compact' | 'icon-only';
  modalPosition?: 'center' | 'top' | 'bottom';
  modalStyle?: 'default' | 'preview';
  /** Content of the preview modal. `element` is a CSS selector, read each time the modal opens. */
  preview?: { text?: string; image?: string; element?: string };
  onShare?: QRL<(platform: string, url: string) => void>;
  onCopy?: QRL<(url: string) => void>;
}

export const SocialShareButton = component$<Props>((props) => {
  const containerRef = useSignal<HTMLDivElement>();


  useVisibleTask$(({ track, cleanup }) => {
    // Rerun on label changes: cleanup destroys the old instance and a new one is created with the new labels
    track(() => props.labels);
    if (typeof window !== 'undefined' && (window as any).SocialShareButton && containerRef.value) {
      const shareButton = new (window as any).SocialShareButton({
        container: containerRef.value,
        // Unset url/title: the library shares the current page and follows route changes
        url: props.url,
        title: props.title,
        description: props.description || '',
        hashtags: props.hashtags || [],
        via: props.via || '',
        message: props.message,
        platforms: props.platforms || ['whatsapp', 'facebook', 'twitter', 'linkedin', 'telegram', 'reddit', 'discord'],
        theme: props.theme || 'dark',
        buttonText: props.buttonText || 'Share',
        labels: props.labels,
        customClass: props.customClass || '',
        buttonStyle: props.buttonStyle || 'default',
        modalPosition: props.modalPosition || 'center',
        modalStyle: props.modalStyle || 'default',
        preview: props.preview,
        onShare: props.onShare,
        onCopy: props.onCopy,
      });


      cleanup(() => {
        if (shareButton && typeof shareButton.destroy === 'function') {
          shareButton.destroy();
        }
      });
    }
  });

  // A changed preview or message goes to the existing instance: recreating it would close an open popup
  useVisibleTask$(({ track }) => {
    const preview = track(() => props.preview);
    const message = track(() => props.message);
    (containerRef.value as any)?._socialShareButtonInstance?.updateOptions({ preview, message });
  });

  return <div ref={containerRef} class="qwik-social-share-wrapper"></div>;
});