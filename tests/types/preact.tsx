/** @jsxImportSource preact */
import { h } from "preact";
import SocialShareButton from "@aossie-org/social-share-button/preact";

export const Valid = () => (
  <SocialShareButton
    showButton={false}
    modalStyle="preview"
    labels={{ share: "Teilen" }}
    onShare={(platform, url) => console.log(platform.length, url.length)}
  />
);

export const withoutJsx = [h(SocialShareButton, {}), h(SocialShareButton, { theme: "light" })];

// @ts-expect-error a misspelled theme
export const WrongTheme = () => <SocialShareButton theme="drak" />;
// @ts-expect-error the component creates its own container
export const WithContainer = () => <SocialShareButton container="#share-button" />;
