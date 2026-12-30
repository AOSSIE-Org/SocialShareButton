import SocialShareButton = require("@aossie-org/social-share-button");
import analytics = require("@aossie-org/social-share-button/analytics");
import type { SocialShareTheme } from "@aossie-org/social-share-button";
import { createElement } from "react";
import { h } from "preact";
import ReactShare from "@aossie-org/social-share-button/react";
import PreactShare from "@aossie-org/social-share-button/preact";

const theme: SocialShareTheme = "light";
const options: SocialShareButton.SocialShareButtonOptions = {
  theme,
  analyticsPlugins: [new analytics.MixpanelAdapter()],
};
new SocialShareButton(options).openModal();

createElement(ReactShare, { theme });
h(PreactShare, {});

// @ts-expect-error a misspelled theme
new SocialShareButton({ theme: "drak" });
