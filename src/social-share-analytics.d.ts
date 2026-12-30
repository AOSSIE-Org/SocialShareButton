/**
 * Types of social-share-analytics.js, for `require()` and the src/ path.
 * social-share-analytics.d.mts has the types for `import`.
 * @license MIT
 */
import type {
  SocialShareAnalyticsPayload,
  SocialShareAnalyticsTracker,
} from "./social-share-types.js";

export type { SocialShareAnalyticsPayload, SocialShareAnalyticsTracker };

/** Base class for your own adapter: override `track`, which does nothing here. */
export class SocialShareAnalyticsPlugin implements SocialShareAnalyticsTracker {
  track(payload: SocialShareAnalyticsPayload): void;
}

/** Sends events to Google Analytics 4 through the `gtag` function on your page. */
export class GoogleAnalyticsAdapter extends SocialShareAnalyticsPlugin {
  constructor(config?: {
    /** Default: "social_share" */
    eventCategory?: string;
  });
}

/**
 * Pushes events to the Google Tag Manager data layer on your page. The values are under
 * `social_share`, such as `social_share.platform`.
 */
export class GoogleTagManagerAdapter extends SocialShareAnalyticsPlugin {
  constructor(config?: {
    /** Name of the global data layer. Default: "dataLayer" */
    dataLayerName?: string;
  });
}

/** Sends events to the Mixpanel script on your page. */
export class MixpanelAdapter extends SocialShareAnalyticsPlugin {}

/** Sends events to the Segment script on your page. */
export class SegmentAdapter extends SocialShareAnalyticsPlugin {}

/** Sends events to the Plausible script on your page. */
export class PlausibleAdapter extends SocialShareAnalyticsPlugin {}

/** Sends events to the PostHog script on your page. */
export class PostHogAdapter extends SocialShareAnalyticsPlugin {}

/** Passes events to your own function. */
export class CustomAdapter extends SocialShareAnalyticsPlugin {
  constructor(onTrack: (payload: SocialShareAnalyticsPayload) => void);
}
