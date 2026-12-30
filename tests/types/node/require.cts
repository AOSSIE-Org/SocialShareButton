import SocialShareButton = require("@aossie-org/social-share-button");
import analytics = require("@aossie-org/social-share-button/analytics");
import type { SocialShareTheme } from "@aossie-org/social-share-button";

const theme: SocialShareTheme = "light";
const options: SocialShareButton.SocialShareButtonOptions = {
  theme,
  analyticsPlugins: [new analytics.MixpanelAdapter()],
};
new SocialShareButton(options).openModal();

// @ts-expect-error a misspelled theme
new SocialShareButton({ theme: "drak" });
