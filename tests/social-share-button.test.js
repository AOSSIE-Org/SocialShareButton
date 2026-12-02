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
  SocialShareButton._scrollToTopOwner = null;
  document.documentElement.scrollTop = 0;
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
    el.setAttribute("data-show-button", "true");
    document.body.appendChild(el);

    await vi.advanceTimersByTimeAsync(20);
    const instance = el._socialShareButtonInstance;
    expect(instance).toBeDefined();
    expect(instance.options).toMatchObject({
      url: "https://auto.example.org",
      platforms: ["whatsapp", "reddit"],
      hashtags: ["a", "b"],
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
      " - Just a description"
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

describe("scrollToTop", () => {
  function setScrollY(y) {
    Object.defineProperty(window, "scrollY", { value: y, configurable: true, writable: true });
    Object.defineProperty(window, "pageYOffset", { value: y, configurable: true, writable: true });
    document.documentElement.scrollTop = y;
    window.dispatchEvent(new Event("scroll"));
  }

  afterEach(() => {
    Object.defineProperty(window, "scrollY", { value: 0, configurable: true, writable: true });
    Object.defineProperty(window, "pageYOffset", { value: 0, configurable: true, writable: true });
    document.documentElement.scrollTop = 0;
  });

  it("is disabled by default and when enabled is false", () => {
    create();
    expect(document.querySelector(".social-share-scroll-top")).toBeNull();

    const otherContainer = document.createElement("div");
    document.body.appendChild(otherContainer);
    new SocialShareButton({
      container: otherContainer,
      url: "https://example.org",
      scrollToTop: { enabled: false },
    });
    expect(document.querySelector(".social-share-scroll-top")).toBeNull();
  });

  it("creates an accessible native button initially hidden and shows after scrolling beyond 300px", () => {
    create({ scrollToTop: { enabled: true } });
    const btn = document.querySelector(".social-share-scroll-top");
    expect(btn).not.toBeNull();
    expect(btn.tagName).toBe("BUTTON");
    expect(btn.type).toBe("button");
    expect(btn.getAttribute("aria-label")).toBe("Scroll to top");
    expect(btn.getAttribute("aria-hidden")).toBe("true");
    expect(btn.tabIndex).toBe(-1);
    expect(btn.classList.contains("bottom-right")).toBe(true);
    expect(btn.classList.contains("visible")).toBe(false);
    expect(btn.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");

    // Remains hidden at or below the default 300px threshold
    setScrollY(200);
    expect(btn.classList.contains("visible")).toBe(false);
    setScrollY(300);
    expect(btn.classList.contains("visible")).toBe(false);

    // Appears beyond 300px and becomes keyboard-focusable
    setScrollY(301);
    expect(btn.classList.contains("visible")).toBe(true);
    expect(btn.getAttribute("aria-hidden")).toBeNull();
    expect(btn.hasAttribute("tabindex")).toBe(false);
  });

  it("disappears and blurs when scrolling back above the threshold", () => {
    create({ scrollToTop: { enabled: true } });
    const btn = document.querySelector(".social-share-scroll-top");

    setScrollY(450);
    expect(btn.classList.contains("visible")).toBe(true);

    btn.focus();
    expect(document.activeElement).toBe(btn);

    setScrollY(150);
    expect(btn.classList.contains("visible")).toBe(false);
    expect(btn.getAttribute("aria-hidden")).toBe("true");
    expect(btn.tabIndex).toBe(-1);
    expect(document.activeElement).not.toBe(btn);
  });

  it("supports a custom showAfter threshold including 0", () => {
    create({ scrollToTop: { enabled: true, showAfter: 120 } });
    const btn = document.querySelector(".social-share-scroll-top");

    setScrollY(120);
    expect(btn.classList.contains("visible")).toBe(false);
    setScrollY(121);
    expect(btn.classList.contains("visible")).toBe(true);

    const zeroContainer = document.createElement("div");
    document.body.appendChild(zeroContainer);
    document.querySelector(".social-share-scroll-top")?.remove();
    SocialShareButton._scrollToTopOwner = null;
    new SocialShareButton({
      container: zeroContainer,
      url: "https://example.org",
      scrollToTop: { enabled: true, showAfter: 0 },
    });
    const zeroBtn = document.querySelector(".social-share-scroll-top");
    setScrollY(0);
    expect(zeroBtn.classList.contains("visible")).toBe(false);
    setScrollY(1);
    expect(zeroBtn.classList.contains("visible")).toBe(true);
  });

  it("smoothly scrolls to top on click and respects prefers-reduced-motion", () => {
    const scrollToSpy = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    vi.stubGlobal(
      "matchMedia",
      vi.fn().mockImplementation((query) => ({
        matches: false,
        media: query,
      }))
    );

    create({ scrollToTop: { enabled: true } });
    const btn = document.querySelector(".social-share-scroll-top");
    setScrollY(500);
    btn.click();

    expect(scrollToSpy).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });

    // When prefers-reduced-motion: reduce is active, use auto scroll behavior
    vi.stubGlobal(
      "matchMedia",
      vi.fn().mockImplementation((query) => ({
        matches: query === "(prefers-reduced-motion: reduce)",
        media: query,
      }))
    );
    btn.click();
    expect(scrollToSpy).toHaveBeenLastCalledWith({ top: 0, behavior: "auto" });
  });

  it("applies custom button colors via CSS custom properties and falls back safely", () => {
    const instance = create({
      scrollToTop: {
        enabled: true,
        buttonColor: "#10b981",
        buttonHoverColor: "#059669",
      },
    });
    const btn = document.querySelector(".social-share-scroll-top");
    expect(btn.style.getPropertyValue("--ssb-scroll-top-bg")).toBe("#10b981");
    expect(btn.style.getPropertyValue("--ssb-scroll-top-hover-bg")).toBe("#059669");

    // Resetting back to defaults removes the custom property overrides
    instance.updateOptions({
      scrollToTop: { buttonColor: "#667eea", buttonHoverColor: "#764ba2" },
    });
    expect(btn.style.getPropertyValue("--ssb-scroll-top-bg")).toBe("");
    expect(btn.style.getPropertyValue("--ssb-scroll-top-hover-bg")).toBe("");

    // Setting only buttonColor inherits it as buttonHoverColor
    instance.destroy();
    new SocialShareButton({
      container,
      url: "https://example.org",
      scrollToTop: { enabled: true, buttonColor: "#ef4444" },
    });
    const nextBtn = document.querySelector(".social-share-scroll-top");
    expect(nextBtn.style.getPropertyValue("--ssb-scroll-top-bg")).toBe("#ef4444");
    expect(nextBtn.style.getPropertyValue("--ssb-scroll-top-hover-bg")).toBe("#ef4444");
  });

  it("supports custom positions and falls back to bottom-right for unsafe positions", () => {
    for (const pos of ["bottom-right", "bottom-left", "top-right", "top-left"]) {
      const el = document.createElement("div");
      document.body.appendChild(el);
      const inst = new SocialShareButton({
        container: el,
        url: "https://example.org",
        scrollToTop: { enabled: true, position: pos },
      });
      const btn = document.querySelector(".social-share-scroll-top");
      expect(btn.classList.contains(pos)).toBe(true);
      inst.destroy();
    }

    const xssInst = create({
      scrollToTop: { enabled: true, position: 'top-left"><img src=x>' },
    });
    const xssBtn = document.querySelector(".social-share-scroll-top");
    expect(xssBtn.classList.contains("bottom-right")).toBe(true);
    expect(xssBtn.querySelector("img")).toBeNull();
    xssInst.destroy();
  });

  it("handles invalid configuration safely without throwing", () => {
    const invalidConfigs = [
      null,
      true,
      false,
      123,
      "enabled",
      [],
      { enabled: "true" },
      { enabled: true, showAfter: -100, position: 42, buttonColor: 99, buttonHoverColor: "" },
      {
        enabled: true,
        showAfter: Number.NaN,
        position: "middle",
        buttonColor: "not-a-color; background: url(x)",
        buttonHoverColor: "invalid-color",
      },
      { enabled: true, showAfter: Infinity },
    ];

    for (const cfg of invalidConfigs) {
      const el = document.createElement("div");
      document.body.appendChild(el);
      let inst;
      expect(() => {
        inst = new SocialShareButton({
          container: el,
          url: "https://example.org",
          scrollToTop: cfg,
        });
      }).not.toThrow();

      if (cfg && typeof cfg === "object" && !Array.isArray(cfg) && cfg.enabled === true) {
        expect(inst.options.scrollToTop).toEqual({
          enabled: true,
          position: "bottom-right",
          showAfter: 300,
          buttonColor: "#667eea",
          buttonHoverColor: "#764ba2",
        });
      } else {
        expect(inst.options.scrollToTop.enabled).toBe(false);
        expect(document.querySelector(".social-share-scroll-top")).toBeNull();
      }
      inst.destroy();
    }
  });

  it("property: arbitrary invalid scrollToTop inputs never throw and preserve safe defaults", () => {
    fc.assert(
      fc.property(fc.anything(), (raw) => {
        const normalized = SocialShareButton._normalizeScrollToTop(raw);
        expect(typeof normalized.enabled).toBe("boolean");
        expect(["bottom-right", "bottom-left", "top-right", "top-left"]).toContain(
          normalized.position
        );
        expect(Number.isFinite(normalized.showAfter) && normalized.showAfter >= 0).toBe(true);
        expect(typeof normalized.buttonColor).toBe("string");
        expect(typeof normalized.buttonHoverColor).toBe("string");
      }),
      { numRuns: 100 }
    );
  });

  it("prevents duplicate buttons on repeated initialization or multiple instances and transfers ownership on destroy", () => {
    const first = create({ scrollToTop: { enabled: true } });
    // Calling constructor again on same container returns existing instance
    const again = create({ scrollToTop: { enabled: true } });
    expect(again).toBe(first);
    // Calling init() or initScrollToTop() repeatedly does not duplicate
    first.init();
    first.initScrollToTop();
    expect(document.querySelectorAll(".social-share-scroll-top")).toHaveLength(1);

    // Second distinct instance on the same page also does not create a duplicate button
    const secondContainer = document.createElement("div");
    document.body.appendChild(secondContainer);
    const second = new SocialShareButton({
      container: secondContainer,
      url: "https://second.example.org",
      scrollToTop: { enabled: true, position: "bottom-left" },
    });
    expect(document.querySelectorAll(".social-share-scroll-top")).toHaveLength(1);

    // Destroying the first transfers ownership to the remaining enabled instance
    first.destroy();
    const transferred = document.querySelector(".social-share-scroll-top");
    expect(transferred).not.toBeNull();
    expect(transferred.classList.contains("bottom-left")).toBe(true);

    // Destroying the last instance removes the button completely
    second.destroy();
    expect(document.querySelectorAll(".social-share-scroll-top")).toHaveLength(0);
  });

  it("works standalone without a container when scrollToTop.enabled is true", () => {
    const inst = new SocialShareButton({ scrollToTop: { enabled: true } });
    expect(document.querySelectorAll(".social-share-scroll-top")).toHaveLength(1);
    setScrollY(400);
    expect(document.querySelector(".social-share-scroll-top").classList.contains("visible")).toBe(
      true
    );
    inst.destroy();
    expect(document.querySelectorAll(".social-share-scroll-top")).toHaveLength(0);
  });

  it("cleans up scroll and click event listeners on destroy and supports toggling via updateOptions", () => {
    const addSpy = vi.spyOn(window, "addEventListener");
    const removeSpy = vi.spyOn(window, "removeEventListener");

    const inst = create({ scrollToTop: { enabled: true } });
    expect(addSpy).toHaveBeenCalledWith("scroll", expect.any(Function), { passive: true });
    const scrollHandler = inst.scrollToTopScrollHandler;

    inst.destroy();
    expect(removeSpy).toHaveBeenCalledWith("scroll", scrollHandler, { passive: true });
    expect(inst.scrollToTopButton).toBeNull();
    expect(() => setScrollY(500)).not.toThrow();

    // Toggling via updateOptions enables, updates, and disables cleanly
    const c2 = document.createElement("div");
    document.body.appendChild(c2);
    const inst2 = new SocialShareButton({ container: c2, url: "https://example.org" });
    expect(document.querySelector(".social-share-scroll-top")).toBeNull();

    inst2.updateOptions({
      scrollToTop: { enabled: true, position: "top-right", showAfter: 200 },
      labels: { scrollToTop: "Back to top" },
    });
    const btn2 = document.querySelector(".social-share-scroll-top");
    expect(btn2).not.toBeNull();
    expect(btn2.classList.contains("top-right")).toBe(true);
    expect(btn2.getAttribute("aria-label")).toBe("Back to top");

    inst2.updateOptions({ scrollToTop: { position: "top-left" } });
    expect(btn2.classList.contains("top-left")).toBe(true);
    expect(btn2.classList.contains("top-right")).toBe(false);

    inst2.updateOptions({ scrollToTop: { enabled: false } });
    expect(document.querySelector(".social-share-scroll-top")).toBeNull();
  });

  it("does not interfere with social sharing functionality when enabled", () => {
    const open = vi.spyOn(window, "open").mockImplementation(() => null);
    const btn = create({ scrollToTop: { enabled: true } });
    btn.button.click();
    expect(btn.isModalOpen).toBe(true);
    btn.modal.querySelector('[data-platform="twitter"]').click();
    expect(open).toHaveBeenCalled();
  });
});
