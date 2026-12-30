/**
 * Types of social-share-button-preact.jsx, for CommonJS files and the src/ path.
 * @license MIT
 */
import type { FunctionComponent } from "preact";
import type { SocialShareButtonOptions } from "./social-share-types.js";

export interface SocialShareButtonProps extends Omit<SocialShareButtonOptions, "container"> {}

declare const SocialShareButton: FunctionComponent<SocialShareButtonProps>;
export default SocialShareButton;
