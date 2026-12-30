import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from "vitest";

/** @type {any} */
let SocialShareButton;

beforeAll(async () => {
  await import("../src/social-share-button.js");
  await import("../src/social-share-button-qr.js");
  SocialShareButton = window.SocialShareButton;
  document.dispatchEvent(new Event("DOMContentLoaded"));
});

let container;
let encodedUrls;
let failQrMake;
let returnNullContext;
let origGetContext;
let origToDataURL;

function installFakeQrcode() {
  window.qrcode = vi.fn(() => {
    let data = "";
    return {
      addData(value) {
        data = value;
        encodedUrls.push(value);
      },
      make() {
        if (failQrMake || data.length > 100) {
          throw new Error("code length overflow");
        }
      },
      getModuleCount() {
        return 21;
      },
      isDark(r, c) {
        return (r + c) % 2 === 0;
      },
    };
  });
}

function create(options = {}) {
  return new SocialShareButton({
    container,
    url: "https://example.org/page-a",
    title: "Page A",
    platforms: ["qrcode", "twitter"],
    ...options,
  });
}

async function flushPromises() {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
}

beforeEach(() => {
  encodedUrls = [];
  failQrMake = false;
  returnNullContext = false;

  origGetContext = HTMLCanvasElement.prototype.getContext;
  origToDataURL = HTMLCanvasElement.prototype.toDataURL;

  HTMLCanvasElement.prototype.getContext = vi.fn(function (type) {
    if (type !== "2d" || returnNullContext) return null;
    return {
      fillStyle: "",
      fillRect: vi.fn(),
    };
  });
  HTMLCanvasElement.prototype.toDataURL = vi.fn(() => "data:image/png;base64,ZmFrZQ==");

  container = document.createElement("div");
  document.body.appendChild(container);
});

afterEach(() => {
  for (const instance of [...SocialShareButton.instances]) instance.destroy();
  delete window.qrcode;
  HTMLCanvasElement.prototype.getContext = origGetContext;
  HTMLCanvasElement.prototype.toDataURL = origToDataURL;
  document.head.querySelectorAll("script").forEach((s) => s.remove());
  document.body.innerHTML = "";
  document.body.style.overflow = "";
  SocialShareButton.openModalCount = 0;
  vi.restoreAllMocks();
});

describe("SocialShareButton QR extension", () => {
  it("re-renders QR panel when updateOptions changes the URL and cleans up old listeners", async () => {
    installFakeQrcode();
    const events = [];
    const onShare = vi.fn();
    const btn = create({ onAnalytics: (e) => events.push(e), onShare });
    btn.openModal();

    btn.share("qrcode");
    await flushPromises();

    expect(encodedUrls).toEqual(["https://example.org/page-a"]);
    expect(btn.modal.querySelectorAll(".social-share-qr-panel")).toHaveLength(1);
    const listenersAfterFirst = btn.listeners.length;

    // Update URL while QR panel is visible: QR must immediately re-encode the new URL
    btn.updateOptions({ url: "https://example.org/page-b" });
    expect(encodedUrls).toEqual(["https://example.org/page-a", "https://example.org/page-b"]);
    expect(btn.modal.querySelectorAll(".social-share-qr-panel")).toHaveLength(1);
    expect(btn.listeners.length).toBe(listenersAfterFirst);

    // Updating QR labels while open updates panel text without re-encoding
    btn.updateOptions({
      labels: { qrScanTitle: "Scan this code", qrDownload: "Save PNG" },
    });
    expect(encodedUrls).toHaveLength(2);
    expect(btn.modal.querySelector(".social-share-qr-panel h4").textContent).toBe("Scan this code");
    expect(btn.modal.querySelector(".social-share-qr-download").textContent).toBe("Save PNG");
    expect(events.filter((e) => e.eventName === "social_share_success")).toHaveLength(1);
    expect(onShare).toHaveBeenCalledWith("qrcode", "https://example.org/page-a");
  });

  it("emits social_share_error and logs warning when qr.make throws or 2D canvas context is null", async () => {
    installFakeQrcode();
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const events = [];
    const onShare = vi.fn();
    const btn = create({
      url: "https://example.org/" + "x".repeat(200),
      onAnalytics: (e) => events.push(e),
      onShare,
    });
    btn.openModal();

    // 1. qr.make() overflow
    btn.share("qrcode");
    await flushPromises();

    expect(events.filter((e) => e.eventName === "social_share_success")).toHaveLength(0);
    expect(events.filter((e) => e.eventName === "social_share_error")).toHaveLength(1);
    expect(onShare).not.toHaveBeenCalled();
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining("code length overflow"));

    // 2. Null 2D canvas context
    events.length = 0;
    returnNullContext = true;
    btn.updateOptions({ url: "https://example.org/ok" });
    btn.share("qrcode");
    await flushPromises();

    expect(events.filter((e) => e.eventName === "social_share_success")).toHaveLength(0);
    expect(events.filter((e) => e.eventName === "social_share_error")).toHaveLength(1);
    expect(btn.modal.querySelector(".social-share-qr-panel")).toBeNull();
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining("Canvas 2D context"));
  });

  it("removes failed or non-defining CDN script tags, emits social_share_error, and allows clean retry", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const events = [];
    const btn = create({ onAnalytics: (e) => events.push(e) });
    btn.openModal();

    // First attempt: script.onerror fires
    btn.share("qrcode");
    let scripts = document.head.querySelectorAll("script");
    expect(scripts).toHaveLength(1);
    scripts[0].onerror();
    await flushPromises();

    expect(document.head.querySelectorAll("script")).toHaveLength(0);
    expect(events.filter((e) => e.eventName === "social_share_error")).toHaveLength(1);
    expect(btn.modal.querySelector('[data-platform="qrcode"]').disabled).toBe(false);

    // Second attempt: script.onload fires WITHOUT defining window.qrcode
    events.length = 0;
    btn.share("qrcode");
    scripts = document.head.querySelectorAll("script");
    expect(scripts).toHaveLength(1);
    scripts[0].onload();
    await flushPromises();

    expect(document.head.querySelectorAll("script")).toHaveLength(0);
    expect(events.filter((e) => e.eventName === "social_share_error")).toHaveLength(1);
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining("window.qrcode is unavailable"));

    // Third attempt: CDN succeeds and defines window.qrcode
    events.length = 0;
    btn.share("qrcode");
    scripts = document.head.querySelectorAll("script");
    expect(scripts).toHaveLength(1);
    installFakeQrcode();
    scripts[0].onload();
    await flushPromises();

    expect(btn.modal.querySelector(".social-share-qr-panel")).not.toBeNull();
    expect(events.filter((e) => e.eventName === "social_share_success")).toHaveLength(1);
  });

  it("aborts in-flight QR load cleanly and clears QR references when destroy() is called", async () => {
    const events = [];
    const btn = create({ onAnalytics: (e) => events.push(e) });
    btn.openModal();

    const qrBtn = btn.modal.querySelector('[data-platform="qrcode"]');
    btn.share("qrcode");
    expect(qrBtn.disabled).toBe(true);

    const script = document.head.querySelector("script");
    expect(script).not.toBeNull();

    // Destroy while CDN script is still in flight
    btn.destroy();
    installFakeQrcode();
    script.onload();
    await flushPromises();

    // Must not emit success/error or mutate the detached QR button after destroy
    expect(events.filter((e) => e.eventName === "social_share_success")).toHaveLength(0);
    expect(events.filter((e) => e.eventName === "social_share_error")).toHaveLength(0);
    expect(qrBtn.disabled).toBe(true);
    expect(btn._qrDownloadBtn).toBeNull();
    expect(btn._qrDownloadHandler).toBeNull();
    expect(btn._qrRenderedUrl).toBeNull();
  });

  it("registers the QR download click handler once and removes it on closeModal", async () => {
    installFakeQrcode();
    const btn = create();
    btn.openModal();

    const beforeCount = btn.listeners.length;
    btn.share("qrcode");
    await flushPromises();

    expect(btn.listeners.length).toBe(beforeCount + 1);
    const downloadBtn = btn.modal.querySelector(".social-share-qr-download");
    expect(downloadBtn.type).toBe("button");

    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    downloadBtn.click();
    expect(clickSpy).toHaveBeenCalledTimes(1);

    btn.closeModal();
    expect(btn.listeners.length).toBe(beforeCount);
    expect(btn.modal.querySelector(".social-share-qr-panel")).toBeNull();
  });

  it("removes stale QR panel on empty URL update and cleans up references when destroyed while open", async () => {
    installFakeQrcode();
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const events = [];
    const btn = create({ onAnalytics: (e) => events.push(e) });
    btn.openModal();

    btn.share("qrcode");
    await flushPromises();
    expect(btn.modal.querySelector(".social-share-qr-panel")).not.toBeNull();

    // Updating to whitespace-only URL must remove the stale panel rather than leaving an outdated QR
    btn.updateOptions({ url: "   " });
    expect(btn.modal.querySelector(".social-share-qr-panel")).toBeNull();
    expect(btn._qrRenderedUrl).toBeNull();

    // Sharing QR with empty URL emits social_share_error
    events.length = 0;
    btn.share("qrcode");
    await flushPromises();
    expect(events.filter((e) => e.eventName === "social_share_error")).toHaveLength(1);
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining("Share URL is empty"));

    // Re-render with valid URL, then destroy while panel is open
    btn.updateOptions({ url: "https://example.org/final" });
    btn.share("qrcode");
    await flushPromises();
    expect(btn._qrDownloadBtn).not.toBeNull();

    btn.destroy();
    expect(btn._qrDownloadBtn).toBeNull();
    expect(btn._qrDownloadHandler).toBeNull();
    expect(btn._qrRenderedUrl).toBeNull();
  });

  it("resets QR button disabled/aria-busy state if modal closes while CDN script is still loading", async () => {
    const events = [];
    const btn = create({ onAnalytics: (e) => events.push(e) });
    btn.openModal();

    const qrBtn = btn.modal.querySelector('[data-platform="qrcode"]');
    btn.share("qrcode");
    expect(qrBtn.disabled).toBe(true);
    expect(qrBtn.getAttribute("aria-busy")).toBe("true");

    const script = document.head.querySelector("script");
    expect(script).not.toBeNull();

    // Closing modal mid-load must immediately re-enable the QR button for the next open
    btn.closeModal();
    expect(qrBtn.disabled).toBe(false);
    expect(qrBtn.hasAttribute("aria-busy")).toBe(false);

    // Late resolution of the cancelled request must not render or emit success
    installFakeQrcode();
    script.onload();
    await flushPromises();
    expect(btn.modal.querySelector(".social-share-qr-panel")).toBeNull();
    expect(events.filter((e) => e.eventName === "social_share_success")).toHaveLength(0);
  });

  it("aborts safely when onAnalytics destroys the instance during social_share_click", async () => {
    let btn;
    btn = create({
      onAnalytics: (e) => {
        if (e.eventName === "social_share_click") {
          btn.destroy();
        }
      },
    });
    btn.openModal();

    expect(() => btn.share("qrcode")).not.toThrow();
    await flushPromises();
    expect(document.head.querySelectorAll("script")).toHaveLength(0);
  });

  it("does not emit social_share_error when consumer onShare throws after a successful render", async () => {
    installFakeQrcode();
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const events = [];
    const btn = create({
      onAnalytics: (e) => events.push(e),
      onShare: () => {
        throw new Error("consumer callback boom");
      },
    });
    btn.openModal();

    const qrBtn = btn.modal.querySelector('[data-platform="qrcode"]');
    btn.share("qrcode");
    await flushPromises();

    expect(btn.modal.querySelector(".social-share-qr-panel")).not.toBeNull();
    expect(events.filter((e) => e.eventName === "social_share_success")).toHaveLength(1);
    expect(events.filter((e) => e.eventName === "social_share_error")).toHaveLength(0);
    expect(qrBtn.disabled).toBe(false);
    expect(qrBtn.hasAttribute("aria-busy")).toBe(false);
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining("consumer callback boom"));
  });

  it("emits social_share_error when updateOptions triggers a failed QR refresh, without emitting on empty URL", async () => {
    installFakeQrcode();
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const events = [];
    const btn = create({ onAnalytics: (e) => events.push(e) });
    btn.openModal();

    btn.share("qrcode");
    await flushPromises();
    events.length = 0;

    // Empty URL intentionally removes the panel without emitting social_share_error
    btn.updateOptions({ url: "" });
    expect(btn.modal.querySelector(".social-share-qr-panel")).toBeNull();
    expect(events.filter((e) => e.eventName === "social_share_error")).toHaveLength(0);

    // Re-open with a valid URL, then refresh to an oversized URL that fails qr.make()
    btn.updateOptions({ url: "https://example.org/valid" });
    btn.share("qrcode");
    await flushPromises();
    events.length = 0;

    btn.updateOptions({ url: "https://example.org/" + "x".repeat(200) });
    expect(btn.modal.querySelector(".social-share-qr-panel")).toBeNull();
    expect(events.filter((e) => e.eventName === "social_share_success")).toHaveLength(0);
    expect(events.filter((e) => e.eventName === "social_share_error")).toHaveLength(1);
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining("code length overflow"));
  });

  it("re-renders an open QR panel after SPA navigation", async () => {
    const originalUrl = window.location.href;
    installFakeQrcode();
    const btn = create({ url: "" });
    btn.openModal();
    btn.share("qrcode");
    await flushPromises();

    try {
      window.history.pushState({}, "", "/next-page");
      SocialShareButton.updateCurrentPage();
      expect(encodedUrls.at(-1)).toBe(window.location.href);
      expect(btn.modal.querySelectorAll(".social-share-qr-panel")).toHaveLength(1);
    } finally {
      window.history.replaceState({}, "", originalUrl);
    }
  });

  it("falls back to the default QR texts when labels are empty", async () => {
    installFakeQrcode();
    const btn = create({ labels: { qrScanTitle: "", qrDownload: "" } });
    btn.openModal();
    btn.share("qrcode");
    await flushPromises();

    const texts = () => {
      const panel = btn.modal.querySelector(".social-share-qr-panel");
      return [panel.querySelector("h4"), panel.querySelector("button")].map((el) => el.textContent);
    };
    expect(texts()).toEqual(["Scan QR Code", "Download QR"]);
    btn.updateOptions({ labels: { qrScanTitle: "Scan me", qrDownload: "Save" } });
    expect(texts()).toEqual(["Scan me", "Save"]);
    btn.updateOptions({ labels: { qrScanTitle: "", qrDownload: "" } });
    expect(texts()).toEqual(["Scan QR Code", "Download QR"]);
  });

  it("keeps the open panel when the QR button is clicked again for the same URL", async () => {
    installFakeQrcode();
    const btn = create();
    btn.openModal();
    btn.share("qrcode");
    await flushPromises();
    const panel = btn.modal.querySelector(".social-share-qr-panel");
    btn.share("qrcode");
    await flushPromises();

    expect(btn.modal.querySelector(".social-share-qr-panel")).toBe(panel);
    expect(encodedUrls).toHaveLength(1);
  });

  it("loads the generator once for two instances and renders both", async () => {
    const second = document.createElement("div");
    document.body.appendChild(second);
    const buttons = [create(), create({ container: second })];
    for (const btn of buttons) {
      btn.openModal();
      btn.share("qrcode");
    }
    const scripts = document.head.querySelectorAll('script[src*="qrcode-generator"]');
    expect(scripts).toHaveLength(1);

    installFakeQrcode();
    scripts[0].onload();
    await flushPromises();
    for (const btn of buttons) {
      expect(btn.modal.querySelectorAll(".social-share-qr-panel")).toHaveLength(1);
    }
  });

  it("stays silent when the CDN load fails after the modal was closed", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const events = [];
    const btn = create({ onAnalytics: (e) => events.push(e.eventName) });
    btn.openModal();
    btn.share("qrcode");
    btn.closeModal();
    document.head.querySelector('script[src*="qrcode-generator"]').onerror();
    await flushPromises();
    expect(events).not.toContain("social_share_error");
  });

  it("ignores QR calls on a destroyed instance", () => {
    installFakeQrcode();
    const events = [];
    const btn = create({ onAnalytics: (e) => events.push(e.eventName) });
    btn.destroy();
    btn.share("qrcode");
    expect(btn.renderQRPanel()).toBe(false);
    expect(events).toEqual([]);
    expect(encodedUrls).toEqual([]);
  });

  it("removes the panel when the URL is not a string or the generator is gone", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    installFakeQrcode();
    const btn = create();
    const showPanel = async () => {
      btn.updateOptions({ url: "https://example.org/page-a" });
      btn.share("qrcode");
      await flushPromises();
      expect(btn.modal.querySelector(".social-share-qr-panel")).not.toBeNull();
    };
    btn.openModal();

    await showPanel();
    btn.updateOptions({ url: null });
    expect(btn.modal.querySelector(".social-share-qr-panel")).toBeNull();
    expect(btn.renderQRPanel()).toBe(false);

    await showPanel();
    delete window.qrcode;
    btn.updateOptions({ url: "https://example.org/page-b" });
    expect(btn.modal.querySelector(".social-share-qr-panel")).toBeNull();
    expect(btn.renderQRPanel()).toBe(false);
  });

  it("reports errors that are thrown as plain strings", async () => {
    // qrcode-generator throws strings, not Error objects
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    window.qrcode = () => {
      throw "code length overflow. (4000>2331)";
    };
    const events = [];
    const btn = create({ onAnalytics: (e) => events.push(e.eventName) });
    btn.openModal();
    btn.share("qrcode");
    await flushPromises();
    expect(events).toContain("social_share_error");
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining("(4000>2331)"));
  });

  it("does not leave the QR button disabled when onAnalytics closes the modal", async () => {
    installFakeQrcode();
    const btn = create({
      onAnalytics: (payload) => {
        if (payload.eventName === "social_share_click") btn.closeModal();
      },
    });
    btn.openModal();
    btn.share("qrcode");
    await flushPromises();

    const qrBtn = btn.modal.querySelector('[data-platform="qrcode"]');
    expect(qrBtn.disabled).toBe(false);
    expect(qrBtn.hasAttribute("aria-busy")).toBe(false);
    expect(btn.modal.querySelector(".social-share-qr-panel")).toBeNull();
  });
});
