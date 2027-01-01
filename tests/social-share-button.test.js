import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from "vitest";
import fc from "fast-check";

/** @type {any} */
let SocialShareButton;

beforeAll(async () => {
  // The library is a classic script: it attaches itself to window instead of exporting
  await import("../src/social-share-button.js");
  SocialShareButton = window.SocialShareButton;
  // jsdom may still report readyState "loading"; fire the event the library waits for to start auto-init
  document.dispatchEvent(new Event("DOMContentLoaded"));
});

const PLATFORMS = [
  "whatsapp",
  "facebook",
  "twitter",
  "linkedin",
  "telegram",
  "reddit",
  "email",
  "pinterest",
  "discord",
];

let container;
// Globals some tests mutate, captured per test so cleanup restores the real values
let originalExecCommand;
let originalUrl;
let originalTitle;

function create(options = {}) {
  return new SocialShareButton({
    container,
    url: "https://example.org/page?a=1&b=2",
    title: "Hello & welcome",
    ...options,
  });
}

beforeEach(() => {
  originalExecCommand = Object.getOwnPropertyDescriptor(document, "execCommand");
  originalUrl = window.location.href;
  originalTitle = document.title;
  vi.useFakeTimers();
  container = document.createElement("div");
  document.body.appendChild(container);
});

afterEach(() => {
  // Let the library's batched auto-init timer finish so its internal throttle resets between tests
  vi.runOnlyPendingTimers();
  for (const instance of [...SocialShareButton.instances]) instance.destroy();
  // jsdom defines execCommand on Document.prototype, so usually there is no own property to restore
  if (originalExecCommand) Object.defineProperty(document, "execCommand", originalExecCommand);
  else delete document.execCommand;
  window.history.replaceState(window.history.state, "", originalUrl);
  document.title = originalTitle;
  document.body.innerHTML = "";
  document.body.style.overflow = "";
  SocialShareButton.openModalCount = 0;
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("getShareURL", () => {
  it("builds the intent URL for every supported platform", () => {
    const btn = create({ via: "aossie_org", hashtags: ["oss", "gsoc"] });
    expect(btn.getShareURL("linkedin")).toBe(
      "https://www.linkedin.com/sharing/share-offsite/?url=https%3A%2F%2Fexample.org%2Fpage%3Fa%3D1%26b%3D2"
    );
    expect(btn.getShareURL("twitter")).toMatch(
      /^https:\/\/twitter\.com\/intent\/tweet\?text=.+&url=.+&via=aossie_org$/
    );
    expect(btn.getShareURL("email")).toMatch(/^mailto:\?subject=Hello%20%26%20welcome&body=/);
    expect(btn.getShareURL("discord")).toBe("https://discord.com/channels/@me");
  });

  it("returns an empty string for an unknown platform or for qrcode", () => {
    expect(create().getShareURL("myspace")).toBe("");
    expect(create().getShareURL("qrcode")).toBe("");
  });

  it("puts hashtags into the shared text and omits via when not set", () => {
    const btn = create({ hashtags: ["oss", "gsoc"] });
    const text = new URL(btn.getShareURL("twitter")).searchParams.get("text");
    expect(text).toContain("#oss #gsoc");
    expect(btn.getShareURL("twitter")).not.toContain("&via=");
  });

  // WhatsApp has no parameter for the link: it has to be part of the message
  describe("whatsapp", () => {
    /** The message a visitor would send, after checking that nothing else is in the link. */
    const messageFor = (options) => {
      const btn = create({ container: null, ...options }); // no container, so no dialog to build
      const shareUrl = new URL(btn.getShareURL("whatsapp"));
      btn.destroy();
      expect(shareUrl.origin + shareUrl.pathname).toBe("https://wa.me/");
      expect([...shareUrl.searchParams.keys()]).toEqual(["text"]);
      return shareUrl.searchParams.get("text");
    };

    it("sends the title, description, hashtags and link in one message", () => {
      const message = messageFor({ description: "50% off & more", hashtags: ["oss", "gsoc"] });
      expect(message).toBe(
        "Hello & welcome\n\n50% off & more\n\n#oss #gsoc\n\nhttps://example.org/page?a=1&b=2"
      );
    });

    it("leaves no gap when there is no description or hashtag", () => {
      expect(messageFor()).toBe("Hello & welcome\n\nhttps://example.org/page?a=1&b=2");
    });

    it("property: any title, description and link arrive unchanged", () => {
      fc.assert(
        fc.property(
          fc.webUrl({ withQueryParameters: true, withFragments: true }),
          fc.string({ unit: "binary", minLength: 1 }),
          fc.string({ unit: "binary" }),
          (url, title, description) => {
            const message = messageFor({ url, title, description });
            // The line break before the link keeps it clickable
            expect(message).toBe([title, description, url].filter(Boolean).join("\n\n"));
          }
        ),
        { numRuns: 60 }
      );
    });
  });

  describe("share text", () => {
    // Where each platform's share link carries the text. LinkedIn and Discord take none.
    const TEXT_PARAMS = {
      whatsapp: "text",
      facebook: "quote",
      twitter: "text",
      telegram: "text",
      reddit: "title",
      email: "body",
      pinterest: "description",
    };
    const LINK = "https://example.org/page?a=1&b=2";
    const withLink = (platform, text) =>
      ["whatsapp", "email"].includes(platform) ? `${text}\n\n${LINK}` : text;
    const textOf = (btn, platform) =>
      new URL(btn.getShareURL(platform)).searchParams.get(TEXT_PARAMS[platform]);

    it("contains only the title, description, hashtags and link", () => {
      const btn = create({ description: "About it", hashtags: ["oss", "gsoc"] });
      const texts = Object.keys(TEXT_PARAMS).map((platform) => [platform, textOf(btn, platform)]);
      expect(Object.fromEntries(texts)).toEqual({
        whatsapp: `Hello & welcome\n\nAbout it\n\n#oss #gsoc\n\n${LINK}`,
        facebook: "Hello & welcome\n\nAbout it\n\n#oss #gsoc",
        twitter: "Hello & welcome\n\nAbout it\n#oss #gsoc",
        telegram: "Hello & welcome\n\nAbout it\n\n#oss #gsoc",
        reddit: "Hello & welcome - About it",
        email: `Hello & welcome\n\nAbout it\n\n${LINK}`,
        pinterest: "Hello & welcome - About it",
      });
    });

    it.each(Object.keys(TEXT_PARAMS))("a message string replaces the text on %s", (platform) => {
      const btn = create({
        message: "Read this & reply",
        description: "About it",
        hashtags: ["oss"],
      });
      expect(textOf(btn, platform)).toBe(withLink(platform, "Read this & reply"));
    });

    it("a message object replaces the text only on the platforms it names", () => {
      const btn = create({ message: { twitter: "For X", email: "For email" } });
      expect(textOf(btn, "twitter")).toBe("For X");
      expect(textOf(btn, "email")).toBe(`For email\n\n${LINK}`);
      expect(textOf(btn, "telegram")).toBe("Hello & welcome");
    });

    it("keeps the link, the email subject and via when there is a message", () => {
      const btn = create({ message: "Mine", via: "aossie_org" });
      const params = (platform) => new URL(btn.getShareURL(platform)).searchParams;
      expect(params("email").get("subject")).toBe("Hello & welcome");
      expect(params("twitter").get("url")).toBe(LINK);
      expect(params("twitter").get("via")).toBe("aossie_org");
    });

    it("a message does not change the platforms that take only a link", () => {
      const plain = create();
      const urls = ["linkedin", "discord"].map((platform) => plain.getShareURL(platform));
      plain.updateOptions({ message: "Mine" });
      expect(["linkedin", "discord"].map((platform) => plain.getShareURL(platform))).toEqual(urls);
    });

    it.each([[undefined], [null], [""], [{}], [{ twitter: "" }], [42]])(
      "uses the default text when message is %j",
      (message) => {
        const btn = create({ message });
        expect(textOf(btn, "twitter")).toBe("Hello & welcome");
        btn.updateOptions({ message });
        expect(textOf(btn, "twitter")).toBe("Hello & welcome");
      }
    );

    it("updateOptions changes the message of an existing button", () => {
      const btn = create({ message: "Before" });
      btn.updateOptions({ message: "After" });
      expect(textOf(btn, "whatsapp")).toBe(`After\n\n${LINK}`);
    });

    it("property: a message arrives unchanged and cannot add query parameters", () => {
      const btn = create();
      fc.assert(
        fc.property(fc.string({ unit: "binary", minLength: 1 }), (message) => {
          btn.updateOptions({ message });
          for (const platform of Object.keys(TEXT_PARAMS)) {
            expect(textOf(btn, platform)).toBe(withLink(platform, message));
            expect([...new URL(btn.getShareURL(platform)).searchParams]).toHaveLength(
              platform === "whatsapp" ? 1 : 2
            );
          }
        }),
        { numRuns: 60 }
      );
    });
  });

  it("property: the shared page URL survives encoding round-trip on every http platform", () => {
    fc.assert(
      fc.property(
        fc.webUrl({ withQueryParameters: true, withFragments: true }),
        fc.string(),
        (url, title) => {
          const btn = create({ url, title: title || "t" });
          const params = {
            facebook: "u",
            twitter: "url",
            linkedin: "url",
            telegram: "url",
            reddit: "url",
            pinterest: "url",
          };
          for (const [platform, key] of Object.entries(params)) {
            expect(new URL(btn.getShareURL(platform)).searchParams.get(key)).toBe(url);
          }
          btn.destroy();
        }
      ),
      { numRuns: 60 }
    );
  });

  it("property: user-controlled text can never inject extra query parameters", () => {
    fc.assert(
      fc.property(fc.string(), fc.string(), (title, description) => {
        const btn = create({ title: title || "t", description });
        const params = new URL(btn.getShareURL("reddit")).searchParams;
        expect([...params.keys()]).toEqual(["url", "title"]);
        btn.destroy();
      }),
      { numRuns: 60 }
    );
  });
});

describe("rendering", () => {
  it("renders the trigger button in the container and a hidden modal with one button per platform", () => {
    create({ platforms: ["whatsapp", "linkedin"], buttonText: "Spread the word" });
    const button = container.querySelector(".social-share-btn");
    expect(button).not.toBeNull();
    expect(button.getAttribute("aria-label")).toBe("Share");
    expect(button.textContent).toContain("Spread the word");

    const modal = document.querySelector(".social-share-modal-overlay");
    expect(modal.style.display).toBe("none");
    const platforms = [...modal.querySelectorAll(".social-share-platform-btn")].map(
      (b) => b.dataset.platform
    );
    expect(platforms).toEqual(["whatsapp", "linkedin"]);
    expect(modal.querySelector(".social-share-link-input input").value).toBe(
      "https://example.org/page?a=1&b=2"
    );
  });

  it("skips the trigger button when showButton is false", () => {
    create({ showButton: false });
    expect(container.querySelector(".social-share-btn")).toBeNull();
    expect(document.querySelector(".social-share-modal-overlay")).not.toBeNull();
  });

  it("returns the existing instance for the same container instead of rendering twice", () => {
    const first = create();
    const second = create();
    expect(second).toBe(first);
    expect(container.querySelectorAll(".social-share-btn")).toHaveLength(1);
  });

  it("does not initialise when the container selector matches nothing", () => {
    const btn = new SocialShareButton({ container: "#missing", url: "https://x.org" });
    expect(btn.modal).toBeNull();
    expect(SocialShareButton.instances.has(btn)).toBe(false);
  });

  it("applies and removes custom colours on hover", () => {
    const btn = create({ buttonColor: "rgb(1, 2, 3)", buttonHoverColor: "rgb(4, 5, 6)" });
    expect(btn.button.style.backgroundColor).toBe("rgb(1, 2, 3)");
    btn.button.dispatchEvent(new Event("mouseenter"));
    expect(btn.button.style.backgroundColor).toBe("rgb(4, 5, 6)");
    btn.button.dispatchEvent(new Event("mouseleave"));
    expect(btn.button.style.backgroundColor).toBe("rgb(1, 2, 3)");
  });

  it("renders buttonText as text, never as HTML", () => {
    const payload = '<img src=x onerror="window.__xss = true">';
    const btn = create({ buttonText: payload });
    expect(btn.button.querySelector("img")).toBeNull();
    expect(btn.button.querySelector("span").textContent).toBe(payload);
  });

  it("keeps any buttonText string out of the markup (property)", () => {
    fc.assert(
      fc.property(fc.string(), (text) => {
        const el = document.createElement("div");
        document.body.appendChild(el);
        const btn = new SocialShareButton({
          container: el,
          url: "https://x.org",
          buttonText: text || "x",
        });
        const label = btn.button.querySelector("span");
        const ok = label.textContent === (text || "x") && label.children.length === 0;
        btn.destroy();
        el.remove();
        return ok;
      }),
      { numRuns: 50 }
    );
  });

  it("only accepts known modal positions", () => {
    create({ modalPosition: 'center"><img src=x onerror="window.__xss = true">' });
    const content = document.querySelector(".social-share-modal-content");
    expect(content.className).toBe("social-share-modal-content center");
    expect(document.querySelector(".social-share-modal-overlay img")).toBeNull();
  });

  it("keeps a supported modal position", () => {
    create({ modalPosition: "bottom" });
    expect(document.querySelector(".social-share-modal-content").classList.contains("bottom")).toBe(
      true
    );
  });
});

describe("modal", () => {
  it("opens on click, locks body scroll, and closes on Escape", () => {
    const btn = create();
    btn.button.click();
    expect(btn.isModalOpen).toBe(true);
    expect(btn.modal.style.display).toBe("flex");
    expect(document.body.style.overflow).toBe("hidden");
    vi.advanceTimersByTime(10);
    expect(btn.modal.classList.contains("active")).toBe(true);

    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    vi.advanceTimersByTime(200);
    expect(btn.isModalOpen).toBe(false);
    expect(btn.modal.style.display).toBe("none");
    expect(document.body.style.overflow).toBe("");
  });

  it("closes from the close button and from a click on the overlay, but not from inside the content", () => {
    const btn = create();
    btn.openModal();
    btn.modal.querySelector(".social-share-modal-content").click();
    vi.advanceTimersByTime(200);
    expect(btn.isModalOpen).toBe(true);

    btn.modal.querySelector(".social-share-modal-close").click();
    vi.advanceTimersByTime(200);
    expect(btn.isModalOpen).toBe(false);

    btn.openModal();
    btn.modal.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    vi.advanceTimersByTime(200);
    expect(btn.isModalOpen).toBe(false);
  });

  it("keeps body scroll locked until the last of several open modals closes", () => {
    document.body.style.overflow = "auto";
    const a = create();
    const otherContainer = document.createElement("div");
    document.body.appendChild(otherContainer);
    const b = new SocialShareButton({ container: otherContainer, url: "https://b.org" });

    a.openModal();
    b.openModal();
    a.closeModal();
    vi.advanceTimersByTime(200);
    expect(document.body.style.overflow).toBe("hidden");
    b.closeModal();
    vi.advanceTimersByTime(200);
    expect(document.body.style.overflow).toBe("auto");
  });

  it("property: any sequence of open/close calls leaves the lock counter consistent", () => {
    fc.assert(
      fc.property(fc.array(fc.boolean(), { maxLength: 12 }), (ops) => {
        const btn = create();
        for (const open of ops) open ? btn.openModal() : btn.closeModal();
        vi.advanceTimersByTime(500);
        expect(SocialShareButton.openModalCount).toBe(btn.isModalOpen ? 1 : 0);
        expect(document.body.style.overflow).toBe(btn.isModalOpen ? "hidden" : "");
        btn.destroy();
        expect(SocialShareButton.openModalCount).toBe(0);
      }),
      { numRuns: 50 }
    );
  });
});

describe("share", () => {
  it("opens the platform intent in a popup and reports the share", () => {
    const open = vi.spyOn(window, "open").mockImplementation(() => null);
    const onShare = vi.fn();
    const btn = create({ onShare });
    btn.modal.querySelector('[data-platform="linkedin"]').click();
    expect(open).toHaveBeenCalledWith(
      btn.getShareURL("linkedin"),
      "_blank",
      "noopener,noreferrer,width=600,height=600"
    );
    expect(onShare).toHaveBeenCalledWith("linkedin", "https://example.org/page?a=1&b=2");
  });

  it("copies the link and opens Discord DMs for discord", () => {
    const open = vi.spyOn(window, "open").mockImplementation(() => null);
    const writeText = vi.fn(() => Promise.resolve());
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    const btn = create();
    btn.share("discord");
    expect(writeText).toHaveBeenCalledWith("https://example.org/page?a=1&b=2");
    expect(open).toHaveBeenCalledWith(
      "https://discord.com/channels/@me",
      "_blank",
      "noopener,noreferrer"
    );
  });

  it("emits an error event instead of opening anything for an unknown platform", () => {
    const open = vi.spyOn(window, "open").mockImplementation(() => null);
    const onAnalytics = vi.fn();
    create({ onAnalytics }).share("myspace");
    expect(open).not.toHaveBeenCalled();
    expect(onAnalytics).toHaveBeenCalledWith(
      expect.objectContaining({
        eventName: "social_share_error",
        errorMessage: expect.stringContaining("myspace"),
      })
    );
  });
});

describe("copyLink", () => {
  it("uses the Clipboard API, shows feedback, then resets it", async () => {
    const writeText = vi.fn(() => Promise.resolve());
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    const onCopy = vi.fn();
    const btn = create({ onCopy });
    const copyBtn = btn.modal.querySelector(".social-share-copy-btn");

    copyBtn.click();
    await vi.waitFor(() => expect(copyBtn.textContent).toBe("Copied!"));
    expect(onCopy).toHaveBeenCalledWith("https://example.org/page?a=1&b=2");
    vi.advanceTimersByTime(2000);
    expect(copyBtn.textContent).toBe("Copy");
  });

  it("falls back to execCommand when the Clipboard API is missing", () => {
    vi.stubGlobal("navigator", {});
    document.execCommand = vi.fn(() => true);
    const btn = create();
    btn.copyLink();
    expect(document.execCommand).toHaveBeenCalledWith("copy");
    expect(btn.modal.querySelector(".social-share-copy-btn").textContent).toBe("Copied!");
  });

  it("falls back when the Clipboard API rejects, and shows Failed if that throws too", async () => {
    vi.stubGlobal("navigator", {
      clipboard: { writeText: () => Promise.reject(new Error("denied")) },
    });
    document.execCommand = vi.fn(() => {
      throw new Error("blocked");
    });
    const btn = create();
    const copyBtn = btn.modal.querySelector(".social-share-copy-btn");
    btn.copyLink();
    await vi.waitFor(() => expect(copyBtn.textContent).toBe("Failed"));
    vi.advanceTimersByTime(2000);
    expect(copyBtn.textContent).toBe("Copy");
  });
});

describe("analytics", () => {
  it("delivers the same versioned payload via DOM event, callback and plugins", () => {
    const onAnalytics = vi.fn();
    const plugin = { track: vi.fn() };
    const domListener = vi.fn();
    document.addEventListener("social-share", domListener);
    const btn = create({ onAnalytics, analyticsPlugins: [plugin], componentId: "hero" });

    btn.openModal();
    const payload = onAnalytics.mock.calls[0][0];
    expect(payload).toMatchObject({
      version: "1.0",
      source: "social-share-button",
      eventName: "social_share_popup_open",
      interactionType: "popup_open",
      platform: null,
      componentId: "hero",
      url: "https://example.org/page?a=1&b=2",
    });
    expect(plugin.track).toHaveBeenCalledWith(payload);
    expect(domListener.mock.calls[0][0].detail).toEqual(payload);
    document.removeEventListener("social-share", domListener);
  });

  it("emits nothing when analytics is disabled", () => {
    const onAnalytics = vi.fn();
    create({ analytics: false, onAnalytics }).openModal();
    expect(onAnalytics).not.toHaveBeenCalled();
  });

  it("isolates failures: a throwing callback or plugin does not stop the others", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "log").mockImplementation(() => {});
    const good = { track: vi.fn() };
    const btn = create({
      debug: true,
      onAnalytics: () => {
        throw new Error("callback broke");
      },
      analyticsPlugins: [
        {
          track: () => {
            throw new Error("plugin broke");
          },
        },
        null,
        good,
      ],
    });
    btn.openModal();
    expect(good.track).toHaveBeenCalled();
    expect(warn).toHaveBeenCalledTimes(2);
  });
});

describe("updateOptions and SPA routing", () => {
  it("updates the URL shown in the modal and re-applies colours", () => {
    const btn = create();
    btn.updateOptions({ url: "https://new.example.org", buttonColor: "rgb(9, 9, 9)" });
    expect(btn.modal.querySelector(".social-share-link-input input").value).toBe(
      "https://new.example.org"
    );
    expect(btn.button.style.backgroundColor).toBe("rgb(9, 9, 9)");
  });

  it("refreshes auto-detected url/title on route change but keeps caller-supplied ones", () => {
    const dynamic = new SocialShareButton({ container });
    const fixedContainer = document.createElement("div");
    document.body.appendChild(fixedContainer);
    const fixed = new SocialShareButton({
      container: fixedContainer,
      url: "https://fixed.org",
      title: "Fixed",
    });

    window.history.pushState({}, "", "/new-route");
    document.title = "New page";
    vi.advanceTimersByTime(60);

    expect(dynamic.options.url).toBe(window.location.href);
    expect(dynamic.options.title).toBe("New page");
    expect(fixed.options.url).toBe("https://fixed.org");
    expect(fixed.options.title).toBe("Fixed");
  });

  // The framework wrappers pass every option on each update, with undefined for the ones that are not set
  it("goes back to following the page when url and title are updated to undefined", () => {
    const btn = create();
    document.title = "Current page";
    btn.updateOptions({ url: undefined, title: undefined });
    expect(btn.options.url).toBe(window.location.href);
    expect(btn.options.title).toBe("Current page");
    expect(btn.modal.querySelector(".social-share-link-input input").value).toBe(
      window.location.href
    );

    window.history.pushState({}, "", "/after-reset");
    document.title = "Next page";
    vi.advanceTimersByTime(60);
    expect(btn.options.url).toBe(window.location.href);
    expect(btn.options.title).toBe("Next page");
  });

  it("keeps url and title unchanged when an update leaves them out", () => {
    const btn = create();
    btn.updateOptions({ description: "New" });
    window.history.pushState({}, "", "/unrelated-update");
    vi.advanceTimersByTime(60);
    expect(btn.options.url).toBe("https://example.org/page?a=1&b=2");
    expect(btn.options.title).toBe("Hello & welcome");
  });

  it("clears url and title instead of throwing when they are updated to undefined without a DOM", () => {
    const btn = new SocialShareButton({ url: "https://example.org", title: "Title" });
    vi.stubGlobal("window", undefined);
    vi.stubGlobal("document", undefined);
    try {
      btn.updateOptions({ url: undefined, title: undefined });
    } finally {
      vi.unstubAllGlobals();
    }
    expect(btn.options.url).toBe("");
    expect(btn.options.title).toBe("");
  });

  it("does not change the options object passed to updateOptions", () => {
    const options = { url: undefined, title: undefined };
    create().updateOptions(options);
    expect(options).toEqual({ url: undefined, title: undefined });
    expect(options.url).toBeUndefined();
  });
});

describe("labels", () => {
  const hindi = {
    share: "शेयर करें",
    close: "बंद करें",
    copy: "कॉपी करें",
    copied: "कॉपी हो गया!",
    copyFailed: "विफल",
    urlLabel: "शेयर करने का URL",
  };

  function modalText(btn) {
    const m = btn.modal;
    return {
      share: m.querySelector(".social-share-modal-header h3").textContent,
      close: m.querySelector(".social-share-modal-close").getAttribute("aria-label"),
      copy: m.querySelector(".social-share-copy-btn").textContent,
      urlLabel: m.querySelector(".social-share-link-input input").getAttribute("aria-label"),
      button: btn.button.getAttribute("aria-label"),
    };
  }

  it("uses the English defaults when no labels are given", () => {
    expect(modalText(create())).toEqual({
      share: "Share",
      close: "Close",
      copy: "Copy",
      urlLabel: "URL to share",
      button: "Share",
    });
  });

  it("applies translated labels to the button, modal and copy feedback", async () => {
    vi.stubGlobal("navigator", { clipboard: { writeText: vi.fn(() => Promise.resolve()) } });
    const btn = create({ labels: hindi });
    expect(modalText(btn)).toEqual({
      share: hindi.share,
      close: hindi.close,
      copy: hindi.copy,
      urlLabel: hindi.urlLabel,
      button: hindi.share,
    });
    const copyBtn = btn.modal.querySelector(".social-share-copy-btn");
    copyBtn.click();
    await vi.waitFor(() => expect(copyBtn.textContent).toBe(hindi.copied));
    vi.advanceTimersByTime(2000);
    expect(copyBtn.textContent).toBe(hindi.copy);
  });

  it("shows the translated failure text when copying fails", () => {
    vi.stubGlobal("navigator", {});
    document.execCommand = vi.fn(() => {
      throw new Error("blocked");
    });
    const btn = create({ labels: hindi });
    btn.copyLink();
    expect(btn.modal.querySelector(".social-share-copy-btn").textContent).toBe(hindi.copyFailed);
  });

  it("keeps defaults for keys that are not translated", () => {
    expect(modalText(create({ labels: { share: "Teilen" } }))).toMatchObject({
      share: "Teilen",
      copy: "Copy",
    });
  });

  it("updates labels on an existing instance and keeps the others", () => {
    const btn = create({ labels: { copy: "Kopieren" } });
    btn.updateOptions({ labels: { share: "Teilen" } });
    expect(modalText(btn)).toMatchObject({ share: "Teilen", copy: "Kopieren", close: "Close" });
  });

  it("renders labels as text, never as HTML", () => {
    const payload = '<img src=x onerror="window.__xss = true">';
    const btn = create({ labels: { share: payload, copy: payload } });
    expect(btn.modal.querySelector("img")).toBeNull();
    expect(modalText(btn).share).toBe(payload);
  });
});

describe("destroy", () => {
  it("removes DOM, listeners and registry entry, and is idempotent", () => {
    const btn = create();
    btn.openModal();
    btn.destroy();
    expect(container.querySelector(".social-share-btn")).toBeNull();
    expect(document.querySelector(".social-share-modal-overlay")).toBeNull();
    expect(SocialShareButton.instances.has(btn)).toBe(false);
    expect(container._socialShareButtonInstance).toBeUndefined();
    expect(document.body.style.overflow).toBe("");
    expect(() => btn.destroy()).not.toThrow();
  });

  it("ignores a clipboard result that arrives after destroy", async () => {
    let resolve;
    vi.stubGlobal("navigator", {
      clipboard: { writeText: () => new Promise((r) => (resolve = r)) },
    });
    const onCopy = vi.fn();
    const btn = create({ onCopy });
    btn.copyLink();
    btn.destroy();
    resolve();
    await Promise.resolve();
    expect(onCopy).not.toHaveBeenCalled();
  });
});

describe("auto-init from data attributes", () => {
  it("creates an instance for [data-social-share] elements added to the page", async () => {
    const el = document.createElement("div");
    el.setAttribute("data-social-share", "");
    el.setAttribute("data-url", "https://auto.example.org");
    el.setAttribute("data-platforms", "whatsapp, reddit");
    el.setAttribute("data-hashtags", "a, b");
    el.setAttribute("data-message", "Worth reading");
    el.setAttribute("data-show-button", "true");
    document.body.appendChild(el);

    await vi.advanceTimersByTimeAsync(20);
    const instance = el._socialShareButtonInstance;
    expect(instance).toBeDefined();
    expect(instance.options).toMatchObject({
      url: "https://auto.example.org",
      platforms: ["whatsapp", "reddit"],
      hashtags: ["a", "b"],
      message: "Worth reading",
      showButton: true,
    });
  });

  it("destroys the instance when its element is removed from the page", async () => {
    const el = document.createElement("div");
    el.setAttribute("data-social-share", "");
    document.body.appendChild(el);
    await vi.advanceTimersByTimeAsync(20);
    const instance = el._socialShareButtonInstance;
    expect(SocialShareButton.instances.has(instance)).toBe(true);

    el.remove();
    await vi.advanceTimersByTimeAsync(20);
    expect(SocialShareButton.instances.has(instance)).toBe(false);
  });

  it("does not inject markup from data-button-text or data-modal-position", async () => {
    const el = document.createElement("div");
    el.setAttribute("data-social-share", "");
    el.setAttribute("data-button-text", "<img src=x>");
    el.setAttribute("data-modal-position", '"><img src=x>');
    document.body.appendChild(el);
    await vi.advanceTimersByTimeAsync(20);

    expect(el._socialShareButtonInstance).toBeDefined();
    expect(document.querySelector(".social-share-btn img")).toBeNull();
    expect(document.querySelector(".social-share-modal-overlay img")).toBeNull();
    expect(document.querySelector(".social-share-btn span").textContent).toBe("<img src=x>");
  });
});

describe("platform coverage", () => {
  it.each(PLATFORMS)("%s produces a non-empty, well-formed share target", (platform) => {
    const url = create().getShareURL(platform);
    expect(() => new URL(url)).not.toThrow();
  });

  it("qrcode platform renders button and handles label as text", () => {
    const btn = create({ platforms: ["qrcode"] });
    btn.openModal();
    const qrBtn = document.querySelector('.social-share-platform-btn[data-platform="qrcode"]');
    expect(qrBtn).not.toBeNull();
    expect(qrBtn.querySelector("span").textContent).toBe("QR Code");
    expect(btn.getShareURL("qrcode")).toBe("");
  });

  it("qrcode platform renders untrusted label safely as text", () => {
    const btn = create({
      platforms: ["qrcode"],
      labels: { qrcode: '<img src=x onerror="alert(1)">' },
    });
    btn.openModal();
    const qrBtn = document.querySelector('.social-share-platform-btn[data-platform="qrcode"]');
    expect(qrBtn.querySelector("img")).toBeNull();
    expect(qrBtn.querySelector("span").textContent).toBe('<img src=x onerror="alert(1)">');
  });

  it("updates qrcode label through updateOptions", () => {
    const btn = create({ platforms: ["qrcode"] });
    btn.openModal();
    btn.updateOptions({ labels: { qrcode: "Scan Here" } });
    const qrBtn = document.querySelector('.social-share-platform-btn[data-platform="qrcode"]');
    expect(qrBtn.querySelector("span").textContent).toBe("Scan Here");
  });
});

describe("edge cases", () => {
  it("defaults url and title to the current page when not provided", () => {
    document.title = "Current page";
    const btn = new SocialShareButton({ container });
    expect(btn.options.url).toBe(window.location.href);
    expect(btn.options.title).toBe("Current page");
    expect(btn._dynamicUrl).toBe(true);
  });

  it("builds a Pinterest description even without a title", () => {
    const btn = create({ title: "", description: "Just a description" });
    btn.options.title = "";
    expect(new URL(btn.getShareURL("pinterest")).searchParams.get("description")).toBe(
      "Just a description"
    );
  });

  it("navigates the current tab for email instead of opening a popup", () => {
    const open = vi.spyOn(window, "open").mockImplementation(() => null);
    const onAnalytics = vi.fn();
    const btn = create({ onAnalytics });
    try {
      btn.share("email");
    } catch {
      // jsdom does not implement navigation and may throw before onShare runs
    }
    expect(open).not.toHaveBeenCalled();
    // The click is reported before navigating, so it is observable even if navigation throws
    expect(onAnalytics).toHaveBeenCalledWith(
      expect.objectContaining({
        eventName: "social_share_click",
        interactionType: "share",
        platform: "email",
      })
    );
  });

  it("restarts the copy feedback timer when copying twice", async () => {
    const writeText = vi.fn(() => Promise.resolve());
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    const btn = create();
    const copyBtn = btn.modal.querySelector(".social-share-copy-btn");
    btn.copyLink();
    await vi.waitFor(() => expect(copyBtn.textContent).toBe("Copied!"));
    vi.advanceTimersByTime(1500);
    btn.copyLink();
    await vi.waitFor(() => expect(writeText).toHaveBeenCalledTimes(2));
    await Promise.resolve();
    vi.advanceTimersByTime(1000);
    expect(copyBtn.textContent).toBe("Copied!");
    vi.advanceTimersByTime(1000);
    expect(copyBtn.textContent).toBe("Copy");
  });

  it("calls onCopy and restarts feedback in the execCommand fallback too", () => {
    vi.stubGlobal("navigator", {});
    document.execCommand = vi.fn(() => true);
    const onCopy = vi.fn();
    const btn = create({ onCopy });
    const copyBtn = btn.modal.querySelector(".social-share-copy-btn");
    btn.copyLink();
    btn.copyLink();
    expect(onCopy).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(2000);
    expect(copyBtn.textContent).toBe("Copy");
  });

  it("restarts the Failed feedback timer when the fallback fails twice", () => {
    vi.stubGlobal("navigator", {});
    document.execCommand = vi.fn(() => {
      throw new Error("blocked");
    });
    const btn = create();
    const copyBtn = btn.modal.querySelector(".social-share-copy-btn");
    btn.copyLink();
    vi.advanceTimersByTime(1500);
    btn.copyLink();
    vi.advanceTimersByTime(1000);
    expect(copyBtn.textContent).toBe("Failed");
    vi.advanceTimersByTime(1000);
    expect(copyBtn.textContent).toBe("Copy");
  });

  it("does nothing in the fallback after destroy, and cancels pending feedback/close timers on destroy", () => {
    vi.stubGlobal("navigator", {});
    document.execCommand = vi.fn(() => true);
    const btn = create();
    const copyBtn = btn.modal.querySelector(".social-share-copy-btn");
    btn.copyLink();
    btn.openModal();
    btn.closeModal();
    btn.destroy();
    expect(() => vi.advanceTimersByTime(3000)).not.toThrow();
    expect(copyBtn.textContent).toBe("Copied!");
    btn.fallbackCopy(document.createElement("input"), copyBtn);
    expect(document.execCommand).toHaveBeenCalledTimes(1);
  });

  it("ignores open/close calls once destroyed", () => {
    const btn = create();
    btn.destroy();
    expect(() => {
      btn.openModal();
      btn.closeModal();
    }).not.toThrow();
    expect(btn.isModalOpen).toBe(false);
  });

  it("re-applying colours swaps handlers, removes the legacy global style tag, and supports hover-only colours", () => {
    const legacy = document.createElement("style");
    legacy.id = "social-share-custom-colors";
    document.head.appendChild(legacy);
    const btn = create({ buttonColor: "rgb(1, 2, 3)" });
    expect(document.getElementById("social-share-custom-colors")).toBeNull();

    btn.updateOptions({ buttonColor: "", buttonHoverColor: "rgb(7, 7, 7)" });
    expect(btn.button.style.backgroundColor).toBe("");
    btn.button.dispatchEvent(new Event("mouseenter"));
    expect(btn.button.style.backgroundColor).toBe("rgb(7, 7, 7)");
    btn.button.dispatchEvent(new Event("mouseleave"));
    expect(btn.button.style.backgroundColor).toBe("");
  });

  it("recomputes the dynamic-title flag on an external title update", () => {
    const btn = new SocialShareButton({ container, url: "https://x.org" });
    expect(btn._dynamicTitle).toBe(true);
    btn.updateOptions({ title: "Pinned" });
    expect(btn._dynamicTitle).toBe(false);
    btn.updateOptions({ title: "" });
    expect(btn._dynamicTitle).toBe(true);
  });

  it("does not register listeners twice", () => {
    const open = vi.spyOn(window, "open").mockImplementation(() => null);
    const btn = create();
    btn.attachEvents();
    btn.modal.querySelector('[data-platform="reddit"]').click();
    expect(open).toHaveBeenCalledTimes(1);
  });

  it("dispatches analytics on document when the instance has no container", () => {
    const listener = vi.fn();
    document.addEventListener("social-share", listener);
    const btn = new SocialShareButton({ url: "https://x.org", title: "x" });
    btn._emit("social_share_click", "share", { platform: "x" });
    expect(listener).toHaveBeenCalled();
    document.removeEventListener("social-share", listener);
  });

  it("swallows analytics errors silently when debug is off", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const btn = create({
      onAnalytics: () => {
        throw new Error("x");
      },
    });
    btn.openModal();
    expect(warn).not.toHaveBeenCalled();
  });

  it("auto-inits an element that is itself the added node, and ignores nodes the library adds", async () => {
    const wrapper = document.createElement("section");
    const el = document.createElement("div");
    el.setAttribute("data-social-share", "");
    el.setAttribute("data-show-button", "false");
    wrapper.appendChild(el);
    document.body.appendChild(wrapper);
    await vi.advanceTimersByTimeAsync(20);
    expect(el._socialShareButtonInstance).toBeDefined();
    expect(el.querySelector(".social-share-btn")).toBeNull();

    // removing an ancestor of the container also cleans up the instance
    const instance = el._socialShareButtonInstance;
    wrapper.remove();
    await vi.advanceTimersByTimeAsync(20);
    expect(SocialShareButton.instances.has(instance)).toBe(false);
  });
});

describe("preview modal", () => {
  const createPreview = (options = {}) => create({ modalStyle: "preview", ...options });
  /** A second instance needs its own container; the shared one would return the first instance. */
  const ownContainer = () => document.body.appendChild(document.createElement("div"));
  const query = (selector) => document.querySelector(`.social-share-modal-overlay ${selector}`);
  const card = () => query(".social-share-preview");
  const cardText = () => card().textContent;
  const cardImage = () => query(".social-share-preview-image");
  const dialog = () => query(".social-share-modal-content");
  const thisPage = () => window.location.href;

  /** Adds tags to <head>, removed again after the test. */
  const addToHead = (html) => {
    document.head.insertAdjacentHTML("beforeend", html);
    headNodes.push(document.head.lastElementChild);
  };
  let headNodes = [];
  afterEach(() => {
    headNodes.forEach((node) => node.remove());
    headNodes = [];
  });

  const press = (key, shiftKey = false) => {
    const event = new KeyboardEvent("keydown", { key, shiftKey, bubbles: true, cancelable: true });
    document.dispatchEvent(event);
    return event;
  };

  it("leaves the default modal as it was", () => {
    const btn = create({ description: "Not shown", preview: { text: "Not shown" } });
    btn.openModal();
    expect(btn.modal.classList.contains("social-share-modal-preview")).toBe(false);
    expect(card()).toBeNull();
    expect(query("h3").textContent).toBe("Share");
    expect(query(".social-share-copy-btn").textContent).toBe("Copy");
    expect(query(".social-share-platform-icon").getAttribute("style")).toContain(
      "background-color"
    );
    expect(document.activeElement).toBe(document.body);
  });

  it("falls back to the default modal for an unknown modalStyle", () => {
    create({ modalStyle: '"><img src=x>' }).openModal();
    expect(card()).toBeNull();
    expect(query("img")).toBeNull();
  });

  it("is headed by the title and shows the description, link and actions", () => {
    createPreview({ description: "What the page is about" }).openModal();
    expect(query("h3").textContent).toBe("Hello & welcome");
    expect(dialog().getAttribute("role")).toBe("dialog");
    expect(dialog().getAttribute("aria-label")).toBe("Share: Hello & welcome");
    expect(cardText()).toBe("What the page is about");
    expect(query(".social-share-link-title").textContent).toBe("Share this link");
    expect(query(".social-share-link-input input").value).toBe("https://example.org/page?a=1&b=2");
    expect(query(".social-share-copy-btn").textContent).toBe("Copy link");
    expect(query(".social-share-platform-icon").hasAttribute("style")).toBe(false);
  });

  it("uses only prefixed class names, so the page's own .center or .bottom rules cannot match", () => {
    const btn = createPreview({ modalPosition: "bottom", platforms: PLATFORMS });
    expect(btn.modal.classList.contains("social-share-position-bottom")).toBe(true);
    for (const node of btn.modal.querySelectorAll("[class]")) {
      for (const name of node.classList) expect(name).toMatch(/^social-share-/);
    }
    btn.destroy();
    createPreview();
    expect(document.querySelector(".social-share-position-bottom")).toBeNull();
  });

  it("uses the share label as the heading when there is no title", () => {
    const btn = createPreview();
    btn.updateOptions({ title: "" });
    btn.openModal();
    expect(query("h3").textContent).toBe("Share");
    expect(dialog().getAttribute("aria-label")).toBe("Share");
  });

  it("gives the icons a row of their own only when there are too many", () => {
    const stacked = (platforms) => {
      const btn = createPreview({ platforms });
      const result = query(".social-share-footer").classList.contains(
        "social-share-footer-stacked"
      );
      btn.destroy();
      return result;
    };
    expect(stacked(PLATFORMS.slice(0, 6))).toBe(false);
    expect(stacked([...PLATFORMS.slice(0, 6), "myspace"])).toBe(false);
    expect(stacked(PLATFORMS.slice(0, 7))).toBe(true);
  });

  it("translates its labels and lets a caller replace the copy label", () => {
    const btn = createPreview({ labels: { copy: "कॉपी करें", linkTitle: "यह लिंक शेयर करें" } });
    expect(query(".social-share-copy-btn").textContent).toBe("कॉपी करें");
    expect(query(".social-share-link-title").textContent).toBe("यह लिंक शेयर करें");
    btn.updateOptions({ labels: { linkTitle: "Diesen Link teilen" } });
    expect(query(".social-share-link-title").textContent).toBe("Diesen Link teilen");
  });

  it("property: title and text are shown as text, never as HTML", () => {
    fc.assert(
      fc.property(fc.string({ minLength: 1 }), fc.string({ minLength: 1 }), (title, text) => {
        const btn = createPreview({
          title: `<b>${title}</b>`,
          preview: { text: `<i>${text}</i>` },
        });
        btn.openModal();
        expect(query("h3").textContent).toBe(`<b>${title}</b>`);
        expect(cardText()).toBe(`<i>${text}</i>`);
        expect(query("b, i")).toBeNull();
        btn.destroy();
      }),
      { numRuns: 40 }
    );
  });

  describe("page meta tags", () => {
    beforeEach(() => {
      addToHead('<meta property="og:image" content="https://example.org/og.png">');
      addToHead('<meta name="description" content="Meta description">');
    });

    it("describe the card when this page is shared", () => {
      createPreview({ url: undefined }).openModal();
      expect(cardImage().src).toBe("https://example.org/og.png");
      expect(cardImage().alt).toBe("");
      expect(cardText()).toBe("Meta description");
    });

    it("prefer og:description, and an explicit description over both", () => {
      addToHead('<meta property="og:description" content="Social description">');
      const btn = createPreview({ url: undefined });
      btn.openModal();
      expect(cardText()).toBe("Social description");
      btn.updateOptions({ description: "Mine" });
      expect(cardText()).toBe("Mine");
    });

    it("are used when the URL is given but is this page or its canonical address", () => {
      const btn = createPreview({ url: `${thisPage()}#section` });
      btn.openModal();
      expect(cardImage()).not.toBeNull();
      btn.destroy();

      addToHead('<link rel="canonical" href="https://prod.example.org/post/">');
      createPreview({ url: "https://prod.example.org/post" }).openModal();
      expect(cardImage()).not.toBeNull();
    });

    it("are ignored when another page is shared, or the URL cannot be read", () => {
      for (const url of ["https://example.org/other", `${thisPage()}?id=2`, "http://["]) {
        const btn = createPreview({ url });
        btn.openModal();
        expect(cardImage()).toBeNull();
        expect(card().hidden).toBe(true);
        btn.destroy();
      }
    });

    it("do not illustrate custom content, and image can be set or turned off", () => {
      const imageFor = (preview) => {
        const btn = createPreview({ url: undefined, preview });
        btn.openModal();
        const src = cardImage() && cardImage().src;
        btn.destroy();
        return src;
      };
      expect(imageFor({ text: "An answer" })).toBeNull();
      expect(imageFor({ image: "" })).toBeNull();
      expect(imageFor({ text: "An answer", image: "https://example.org/own.png" })).toBe(
        "https://example.org/own.png"
      );
    });
  });

  it("removes an image that fails to load, and hides a card left empty", () => {
    const btn = createPreview({ preview: { image: "https://example.org/404.png" } });
    btn.openModal();
    expect(card().hidden).toBe(false);
    cardImage().dispatchEvent(new Event("error"));
    expect(cardImage()).toBeNull();
    expect(card().hidden).toBe(true);
    btn.destroy();

    createPreview({
      description: "Kept",
      preview: { image: "https://example.org/404.png" },
    }).openModal();
    const image = cardImage();
    SocialShareButton.instances.forEach((instance) => instance.destroy());
    expect(() => image.dispatchEvent(new Event("error"))).not.toThrow();
  });

  describe("element", () => {
    const addAnswer = (html) => {
      const answer = document.createElement("article");
      answer.id = "answer";
      answer.innerHTML = html;
      document.body.appendChild(answer);
      return answer;
    };

    it("shows a copy of an element or selector, as it is when the modal opens", () => {
      const answer = addAnswer("<p>First <strong>draft</strong></p>");
      const btn = createPreview({ preview: { element: "#answer", text: "Unused" } });
      btn.openModal();
      expect(query(".social-share-preview strong").textContent).toBe("draft");
      expect(answer.isConnected).toBe(true);
      btn.closeModal();
      vi.advanceTimersByTime(200);

      answer.innerHTML = "<p>Final</p>";
      btn.openModal();
      expect(cardText()).toBe("Final");
      btn.destroy();

      createPreview({ preview: { element: answer } }).openModal();
      expect(cardText()).toBe("Final");
    });

    it("falls back to text when the element does not exist", () => {
      createPreview({ preview: { element: "#missing", text: "Fallback" } }).openModal();
      expect(cardText()).toBe("Fallback");
    });

    it("does not cover the page when the selector is invalid", () => {
      const btn = createPreview({ preview: { element: "###" } });
      expect(() => btn.openModal()).toThrow();
      expect(btn.modal.style.display).toBe("none");
      expect(document.body.style.overflow).toBe("");
    });

    it("keeps the copy inert and does not disturb the page", async () => {
      addAnswer(`
        <input type="radio" name="size" id="small" checked><label for="small">Small</label>
        <button>Regenerate</button>
        <script>window.previewScriptRan = true</script>
        <iframe></iframe><video autoplay></video>
        <div data-social-share></div>`);
      await vi.advanceTimersByTimeAsync(20); // auto-init creates the button inside the answer
      const before = SocialShareButton.instances.size;

      createPreview({ preview: { element: "#answer" } }).openModal();
      await vi.advanceTimersByTimeAsync(20);

      const body = query(".social-share-preview-body");
      expect(body.hasAttribute("inert")).toBe(true);
      expect(body.getAttribute("aria-hidden")).toBe("true");
      expect(
        body.querySelector("[id], [name], script, iframe, video, .social-share-btn")
      ).toBeNull();
      expect(document.querySelectorAll("#small")).toHaveLength(1);
      expect(document.querySelector("#small").checked).toBe(true);
      expect(SocialShareButton.instances.size).toBe(before + 1); // only the one created above
    });
  });

  describe("fade", () => {
    const setHeights = (scrollHeight, clientHeight) => {
      Object.defineProperty(card(), "scrollHeight", { configurable: true, value: scrollHeight });
      Object.defineProperty(card(), "clientHeight", { configurable: true, value: clientHeight });
    };
    const faded = () => card().classList.contains("social-share-clipped");

    it("appears only while content is cut off, and is checked again when an image loads", () => {
      const btn = createPreview({ preview: { text: "Long", image: "https://example.org/a.png" } });
      setHeights(200, 200);
      btn.openModal();
      expect(faded()).toBe(false);
      setHeights(600, 340);
      cardImage().dispatchEvent(new Event("load"));
      expect(faded()).toBe(true);
    });
  });

  describe("updateOptions while open", () => {
    it("redraws for new content but not for an equal preview object", () => {
      const btn = createPreview({ preview: { text: "One" } });
      btn.openModal();
      const body = query(".social-share-preview-body");
      // React and Preact call this on every render, often with a new object of the same content
      btn.updateOptions({ preview: { text: "One" }, theme: "dark" });
      expect(query(".social-share-preview-body")).toBe(body);
      btn.updateOptions({ preview: { text: "Two" }, title: "New title" });
      expect(cardText()).toBe("Two");
      expect(query("h3").textContent).toBe("New title");
      btn.updateOptions({ preview: undefined });
      expect(card().hidden).toBe(true);
    });

    it("notices when the caller changes its own preview object", () => {
      const preview = { text: "One" };
      const btn = createPreview({ preview });
      btn.openModal();
      for (const text of ["Two", "Three"]) {
        preview.text = text;
        btn.updateOptions({ preview });
        expect(cardText()).toBe(text);
      }
    });

    it("waits for the next opening while closed", () => {
      const btn = createPreview({ preview: { text: "One" } });
      btn.updateOptions({ preview: { text: "Two", image: "https://example.org/a.png" } });
      expect(cardImage()).toBeNull(); // nothing is loaded before someone opens the modal
      btn.openModal();
      expect(cardText()).toBe("Two");
    });
  });

  describe("focus", () => {
    it("moves into the dialog and returns to the trigger on close", () => {
      const btn = createPreview();
      btn.button.focus();
      btn.openModal();
      expect(document.activeElement).toBe(dialog());
      btn.openModal(); // opening twice must not forget where focus came from
      btn.closeModal();
      expect(document.activeElement).toBe(btn.button);
    });

    it("stays inside the dialog while tabbing, skipping the copied content", () => {
      const answer = document.createElement("div");
      answer.innerHTML = "<button>Inside the copy</button>";
      const btn = createPreview({ platforms: ["whatsapp"], preview: { element: answer } });
      btn.openModal();
      vi.advanceTimersByTime(10);
      const close = query(".social-share-modal-close");
      const copy = query(".social-share-copy-btn");

      expect(press("Tab").defaultPrevented).toBe(true); // from the dialog itself
      expect(document.activeElement).toBe(close);
      press("Tab", true);
      expect(document.activeElement).toBe(copy);
      press("Tab");
      expect(document.activeElement).toBe(close);

      query('[data-platform="whatsapp"]').focus();
      expect(press("Tab").defaultPrevented).toBe(false); // the browser moves focus as usual
      btn.button.focus();
      press("Tab");
      expect(document.activeElement).toBe(close);
    });

    it("belongs to the topmost dialog when two are open", () => {
      const below = createPreview();
      const above = createPreview({ container: ownContainer() });
      below.openModal();
      above.openModal();
      vi.advanceTimersByTime(10);

      press("Tab"); // from the dialog itself
      expect(document.activeElement).toBe(above.modal.querySelector(".social-share-modal-close"));
      const icon = above.modal.querySelector(".social-share-platform-btn");
      icon.focus();
      expect(press("Tab").defaultPrevented).toBe(false); // the browser moves focus as usual
      expect(document.activeElement).toBe(icon);

      above.closeModal();
      press("Tab");
      expect(below.modal.contains(document.activeElement)).toBe(true);
    });

    it("is not pulled out of a default dialog that covers the preview", () => {
      const preview = createPreview();
      const above = create({ container: ownContainer() });
      preview.openModal();
      above.openModal();
      vi.advanceTimersByTime(10);
      const copy = above.modal.querySelector(".social-share-copy-btn");
      copy.focus();
      expect(press("Tab").defaultPrevented).toBe(false);
      expect(document.activeElement).toBe(copy);
    });

    it("returns to an outside trigger when destroyed while open, unless it is elsewhere", () => {
      const trigger = document.createElement("button");
      const other = document.createElement("button");
      document.body.append(trigger, other);

      trigger.focus();
      let btn = createPreview({ showButton: false });
      btn.openModal();
      btn.destroy();
      expect(document.activeElement).toBe(trigger);

      btn = createPreview({ showButton: false });
      btn.openModal();
      other.focus();
      btn.destroy();
      expect(document.activeElement).toBe(other);
    });

    it("leaves Tab alone when closed and in the default modal", () => {
      const btn = createPreview();
      expect(press("Tab").defaultPrevented).toBe(false);
      btn.destroy();
      create().openModal();
      vi.advanceTimersByTime(10);
      expect(press("Tab").defaultPrevented).toBe(false);
    });
  });

  it("copies the link and restores its own copy label", async () => {
    vi.stubGlobal("navigator", { clipboard: { writeText: vi.fn().mockResolvedValue() } });
    createPreview().openModal();
    const copy = query(".social-share-copy-btn");
    copy.click();
    await vi.advanceTimersByTimeAsync(0);
    expect(copy.textContent).toBe("Copied!");
    vi.advanceTimersByTime(2000);
    expect(copy.textContent).toBe("Copy link");
  });

  it("can be set up with data attributes", async () => {
    const el = document.createElement("div");
    el.setAttribute("data-social-share", "");
    el.setAttribute("data-modal-style", "preview");
    el.setAttribute("data-preview-text", "<b>From an attribute</b>");
    el.setAttribute("data-preview-image", "https://example.org/a.png");
    document.body.appendChild(el);
    await vi.advanceTimersByTimeAsync(20);
    el._socialShareButtonInstance.openModal();
    expect(cardText()).toBe("<b>From an attribute</b>");
    expect(cardImage().src).toBe("https://example.org/a.png");
  });
});

describe("copy operation consistency", () => {
  it("reports the original page after navigation without marking the new link copied", async () => {
    let finish;
    const writeText = vi.fn(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        })
    );
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    const onCopy = vi.fn();
    const onAnalytics = vi.fn();
    const btn = create({ url: "https://example.org/a", title: "A", onCopy, onAnalytics });
    btn.copyLink();
    btn.updateOptions({ url: "https://example.org/b", title: "B" });
    finish();
    await Promise.resolve();
    expect(writeText).toHaveBeenCalledWith("https://example.org/a");
    expect(onCopy).toHaveBeenCalledWith("https://example.org/a");
    expect(onAnalytics).toHaveBeenCalledWith(
      expect.objectContaining({
        eventName: "social_share_copy",
        url: "https://example.org/a",
        title: "A",
      })
    );
    expect(btn.modal.querySelector(".social-share-copy-btn").textContent).toBe("Copy");
  });

  it("never falls back to copying a different page", async () => {
    vi.stubGlobal("navigator", {
      clipboard: { writeText: vi.fn().mockRejectedValue(new Error("denied")) },
    });
    document.execCommand = vi.fn(() => true);
    const btn = create();
    btn.copyLink();
    btn.updateOptions({ url: "https://example.org/b" });
    await Promise.resolve();
    await Promise.resolve();
    expect(document.execCommand).not.toHaveBeenCalled();
  });

  it.each([true, false])(
    "isolates throwing callbacks with clipboard API available=%s",
    async (modern) => {
      vi.stubGlobal(
        "navigator",
        modern ? { clipboard: { writeText: vi.fn().mockResolvedValue() } } : {}
      );
      document.execCommand = vi.fn(() => true);
      const onCopy = vi.fn(() => {
        throw new Error("consumer error");
      });
      const onAnalytics = vi.fn();
      const btn = create({ onCopy, onAnalytics });
      btn.copyLink();
      await Promise.resolve();
      await Promise.resolve();
      expect(document.execCommand).toHaveBeenCalledTimes(modern ? 0 : 1);
      expect(onCopy).toHaveBeenCalledTimes(1);
      expect(onAnalytics).toHaveBeenCalledTimes(1);
      const copy = btn.modal.querySelector(".social-share-copy-btn");
      expect(copy.textContent).toBe("Copied!");
      vi.advanceTimersByTime(2000);
      expect(copy.textContent).toBe("Copy");
    }
  );
});
