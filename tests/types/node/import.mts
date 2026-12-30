import SocialShareButton, {
  SocialShareButton as Named,
  type SocialShareButtonOptions,
} from "@aossie-org/social-share-button";
import adapters, { CustomAdapter } from "@aossie-org/social-share-button/analytics";
import OldPath from "@aossie-org/social-share-button/src/social-share-button.js";

const options: SocialShareButtonOptions = {
  analyticsPlugins: [new CustomAdapter(({ eventName }) => console.log(eventName))],
};
const share: Named = new SocialShareButton(options);
share.updateOptions({ analyticsPlugins: [new adapters.SegmentAdapter()] });
new OldPath(options).openModal();

// @ts-expect-error a misspelled theme
new SocialShareButton({ theme: "drak" });
