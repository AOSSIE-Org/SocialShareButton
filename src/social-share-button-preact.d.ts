/**
 * Types of social-share-button-preact.jsx.
 * @license MIT
 */
import type { VNode } from "preact";
import type { SocialShareButtonOptions } from "./social-share-types.js";

export interface SocialShareButtonProps extends Omit<SocialShareButtonOptions, "container"> {}

export default function SocialShareButton(props: SocialShareButtonProps): VNode;
