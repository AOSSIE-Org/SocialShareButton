/**
 * Types of social-share-button-react.jsx, for CommonJS files and the src/ path.
 * @license MIT
 */
import type { FC } from "react";
import type { SocialShareButtonOptions } from "./social-share-types.js";

export interface SocialShareButtonProps extends Omit<
  SocialShareButtonOptions,
  "container" | "showButton"
> {}

export const SocialShareButton: FC<SocialShareButtonProps>;
export default SocialShareButton;
