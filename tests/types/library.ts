// These files are only type-checked, never run: `pnpm test:types`.
// They import the package by name, so they go through "exports" in package.json as users do.
import SocialShareButton, {
  SocialShareButton as Named,
  type SocialShareAnalyticsPayload,
  type SocialShareButtonOptions,
  type SocialSharePlatform,
} from "@aossie-org/social-share-button";
import {
  CustomAdapter,
  GoogleAnalyticsAdapter,
  GoogleTagManagerAdapter,
  MixpanelAdapter,
  PlausibleAdapter,
  PostHogAdapter,
  SegmentAdapter,
  SocialShareAnalyticsPlugin,
} from "@aossie-org/social-share-button/analytics";
import "@aossie-org/social-share-button/css";
import "@aossie-org/social-share-button/qr";
import OldPath from "@aossie-org/social-share-button/src/social-share-button.js";

class MyAdapter extends SocialShareAnalyticsPlugin {
  override track({ eventName, platform }: SocialShareAnalyticsPayload) {
    console.log(eventName, platform);
  }
}

const everyOption: Required<SocialShareButtonOptions> = {
  container: document.body,
  url: "https://aossie.org",
  title: "AOSSIE",
  description: "Open source",
  hashtags: ["opensource"],
  via: "aossie_org",
  message: { twitter: "For X", email: "For email" },
  platforms: [
    "whatsapp",
    "facebook",
    "twitter",
    "linkedin",
    "telegram",
    "reddit",
    "pinterest",
    "discord",
    "email",
    "qrcode",
  ],
  buttonStyle: "icon-only",
  buttonText: "Teilen",
  buttonColor: "#16a34a",
  buttonHoverColor: "#15803d",
  customClass: "my-share",
  theme: "light",
  modalPosition: "bottom",
  modalStyle: "preview",
  preview: { element: document.body, text: "Hello", image: "" },
  labels: { share: "Teilen", linkTitle: "Link teilen", qrDownload: "Herunterladen" },
  showButton: false,
  onShare: (platform, url) => console.log(platform satisfies SocialSharePlatform, url),
  onCopy: (url) => console.log(url.length),
  analytics: true,
  onAnalytics: (payload) => console.log(payload.interactionType, payload.errorMessage?.length),
  analyticsPlugins: [
    new GoogleAnalyticsAdapter(),
    new GoogleAnalyticsAdapter({ eventCategory: "share" }),
    new GoogleTagManagerAdapter(),
    new GoogleTagManagerAdapter({ dataLayerName: "myDataLayer" }),
    new MixpanelAdapter(),
    new SegmentAdapter(),
    new PlausibleAdapter(),
    new PostHogAdapter(),
    new CustomAdapter((payload) => console.log(payload.timestamp.toFixed())),
    new MyAdapter(),
    { track: (payload) => console.log(payload.url) },
  ],
  componentId: "header",
  debug: true,
};

const share: Named = new SocialShareButton(everyOption);
share.openModal();
share.closeModal();
share.updateOptions({ url: undefined, title: "New title" });
share.updateOptions({ message: "Same text everywhere" });
share.updateOptions({ message: undefined });
share.share("whatsapp");
share.copyLink();
share.getShareURL("twitter").startsWith("https://");
share.destroy();
SocialShareButton.instances.has(share);
SocialShareButton.updateCurrentPage();
new SocialShareButton();
new OldPath({ container: "#share-button", onShare: null, onCopy: null, onAnalytics: null });

// A handler may name only the platforms it is used with
new SocialShareButton({
  platforms: ["whatsapp", "email"],
  onShare: (platform: "whatsapp" | "email") => console.log(platform),
});

document.addEventListener("social-share", (event) => console.log(event.detail.eventName));
document.body.addEventListener("social-share", (event) => console.log(event.detail.platform));

// @ts-expect-error a misspelled theme
new SocialShareButton({ theme: "drak" });
// @ts-expect-error a misspelled platform
new SocialShareButton({ platforms: ["whatsap"] });
// @ts-expect-error a misspelled platform
new SocialShareButton({ message: { whatsap: "Hello" } });
// @ts-expect-error the dialog has no "top" position
new SocialShareButton({ modalPosition: "top" });
// @ts-expect-error a misspelled option
new SocialShareButton({ buttonColour: "red" });
// @ts-expect-error a label that does not exist
new SocialShareButton({ labels: { coppy: "Kopieren" } });
// @ts-expect-error hashtags must be an array
new SocialShareButton({ hashtags: "opensource" });
// @ts-expect-error the function is required
new CustomAdapter();
// @ts-expect-error the category goes in an object
new GoogleAnalyticsAdapter("share");
// @ts-expect-error the name goes in an object
new GoogleTagManagerAdapter("myDataLayer");
