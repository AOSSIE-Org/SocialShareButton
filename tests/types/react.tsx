import DefaultExport, { SocialShareButton } from "@aossie-org/social-share-button/react";

// The README's Next.js guide adds this, so the package must not declare it differently
declare global {
  interface Window {
    SocialShareButton: any;
  }
}

export const Valid = () => (
  <>
    <DefaultExport />
    <SocialShareButton
      url="https://aossie.org"
      platforms={["whatsapp", "qrcode"]}
      buttonStyle="primary"
      modalStyle="preview"
      preview={{ element: "#answer" }}
      labels={{ share: "Teilen" }}
      onShare={(platform, url) => console.log(platform.length, url.length)}
    />
  </>
);

// @ts-expect-error a misspelled button style
export const WrongStyle = () => <SocialShareButton buttonStyle="primry" />;
// @ts-expect-error the component creates its own container
export const WithContainer = () => <SocialShareButton container="#share-button" />;
// @ts-expect-error the React component always shows its button
export const WithoutButton = () => <SocialShareButton showButton={false} />;
