import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from "vitest";

/** @type {any} */
let SocialShareButton;

function createMockCtx() {
  return {
    fillStyle: "",
    fillRect: vi.fn(),
  };
}

function createMockQRGenerator(options = {}) {
  const calls = [];
  const generator = vi.fn(() => {
    const qr = {
      addData: vi.fn((data) => {
        calls.push(data);
        if (options.onAddData) options.onAddData(data);
      }),
      make: vi.fn(() => {
        if (options.onMake) options.onMake();
      }),
      getModuleCount: vi.fn(() => options.moduleCount ?? 21),
      isDark: vi.fn((row, col) => {
        if (options.onIsDark) return options.onIsDark(row, col);
        return (row + col) % 2 === 0;
      }),
    };
    return qr;
  });
  generator.calls = calls;
  return generator;
}

function mockCanvas2D(ctx = createMockCtx()) {
  const originalCreateElement = document.createElement.bind(document);
  const spy = vi.spyOn(document, "createElement").mockImplementation((tagName, ...rest) => {
    const el = originalCreateElement(tagName, ...rest);
    if (String(tagName).toLowerCase() === "canvas") {
      el.getContext = vi.fn((type) => (type === "2d" ? ctx : null));
      el.toDataURL = vi.fn(() => "data:image/png;base64,MOCK_QR");
    }
    return el;
  });
  return { ctx, spy };
}

async function flushPromises() {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
}

beforeAll(async () => {
  await import("../src/social-share-button.js");
  await import("../src/social-share-button-qr.js");
  SocialShareButton = window.SocialShareButton;
  document.dispatchEvent(new Event("DOMContentLoaded"));
});

let container;
let originalUrl;

function createQRShare(options = {}) {
  return new SocialShareButton({
    container,
    url: "https://example.org/page-a",
    title: "Page A",
    platforms: ["twitter", "qrcode"],
    ...options,
  });
}

beforeEach(() => {
  originalUrl = window.location.href;
  container = document.createElement("div");
  document.body.appendChild(container);
  delete window.qrcode;
});

afterEach(() => {
  for (const instance of [...SocialShareButton.instances]) instance.destroy();
  delete window.qrcode;
  document.querySelectorAll('script[src*="qrcode-generator"]').forEach((script) => script.remove());
  window.history.replaceState(window.history.state, "", originalUrl);
  document.body.innerHTML = "";
  document.body.style.overflow = "";
  SocialShareButton.openModalCount = 0;
  vi.restoreAllMocks();
});

describe("QR extension - Group A: Stale QR Code and Labels", () => {
  it("replaces stale QR panel when URL changes via updateOptions and updates encoded data", async () => {
    const qrGen = createMockQRGenerator();
    window.qrcode = qrGen;
    mockCanvas2D();

    const onAnalytics = vi.fn();
    const onShare = vi.fn();
    const btn = createQRShare({ onAnalytics, onShare });
    btn.openModal();

    btn.share("qrcode");
    await flushPromises();

    expect(qrGen.calls).toEqual(["https://example.org/page-a"]);
    const firstPanel = btn.modal.querySelector(".social-share-qr-panel");
    expect(firstPanel).not.toBeNull();
    const firstDownloadBtn = btn._qrDownloadBtn;
    const removeListenerSpy = vi.spyOn(firstDownloadBtn, "removeEventListener");

    // Update URL while QR panel is open
    btn.updateOptions({ url: "https://example.org/page-b" });

    expect(removeListenerSpy).toHaveBeenCalledWith("click", expect.any(Function));
    expect(qrGen.calls).toEqual(["https://example.org/page-a", "https://example.org/page-b"]);
    const panels = btn.modal.querySelectorAll(".social-share-qr-panel");
    expect(panels).toHaveLength(1);
    expect(panels[0]).not.toBe(firstPanel);
    expect(btn._qrRenderedUrl).toBe("https://example.org/page-b");

    // Triggering share("qrcode") on updated URL reports the updated URL and does not duplicate
    onAnalytics.mockClear();
    onShare.mockClear();
    btn.share("qrcode");
    await flushPromises();

    expect(btn.modal.querySelectorAll(".social-share-qr-panel")).toHaveLength(1);
    expect(onShare).toHaveBeenCalledWith("qrcode", "https://example.org/page-b");
    expect(onAnalytics).toHaveBeenCalledWith(
      expect.objectContaining({
        eventName: "social_share_success",
        platform: "qrcode",
        url: "https://example.org/page-b",
      })
    );
  });

  it("refreshes open QR panel when updateCurrentPage() runs after SPA navigation", async () => {
    const qrGen = createMockQRGenerator();
    window.qrcode = qrGen;
    mockCanvas2D();

    const btn = new SocialShareButton({
      container,
      platforms: ["qrcode"],
    });
    btn.openModal();
    btn.share("qrcode");
    await flushPromises();

    const initialUrl = window.location.href;
    expect(qrGen.calls).toEqual([initialUrl]);

    window.history.replaceState({}, "", "/spa-route-2");
    SocialShareButton.updateCurrentPage();

    expect(qrGen.calls).toEqual([initialUrl, window.location.href]);
    expect(btn.modal.querySelectorAll(".social-share-qr-panel")).toHaveLength(1);
    expect(btn._qrRenderedUrl).toBe(window.location.href);
  });

  it("updates QR panel title and download button labels in place without recreating canvas", async () => {
    const qrGen = createMockQRGenerator();
    window.qrcode = qrGen;
    mockCanvas2D();

    const btn = createQRShare();
    btn.openModal();
    btn.share("qrcode");
    await flushPromises();

    const panel = btn.modal.querySelector(".social-share-qr-panel");
    const canvas = panel.querySelector("canvas");
    expect(panel.querySelector("h4").textContent).toBe("Scan QR Code");
    expect(panel.querySelector(".social-share-qr-download").textContent).toBe("Download QR");

    btn.updateOptions({
      labels: {
        qrScanTitle: "Scan this code",
        qrDownload: "Save PNG",
      },
    });

    expect(qrGen).toHaveBeenCalledTimes(1);
    expect(btn.modal.querySelector(".social-share-qr-panel")).toBe(panel);
    expect(panel.querySelector("canvas")).toBe(canvas);
    expect(panel.querySelector("h4").textContent).toBe("Scan this code");
    expect(panel.querySelector(".social-share-qr-download").textContent).toBe("Save PNG");
  });

  it("does not duplicate panels or recreate canvas on repeated clicks with unchanged URL", async () => {
    const qrGen = createMockQRGenerator();
    window.qrcode = qrGen;
    mockCanvas2D();

    const btn = createQRShare();
    btn.openModal();

    btn.share("qrcode");
    await flushPromises();
    const initialPanel = btn._qrPanel;

    btn.share("qrcode");
    await flushPromises();

    expect(qrGen).toHaveBeenCalledTimes(1);
    expect(btn.modal.querySelectorAll(".social-share-qr-panel")).toHaveLength(1);
    expect(btn._qrPanel).toBe(initialPanel);
  });

  it("never leaves a stale QR panel if updating to an invalid URL fails", async () => {
    window.qrcode = createMockQRGenerator();
    mockCanvas2D();

    const onAnalytics = vi.fn();
    const btn = createQRShare({ onAnalytics });
    btn.openModal();
    btn.share("qrcode");
    await flushPromises();
    expect(btn.modal.querySelectorAll(".social-share-qr-panel")).toHaveLength(1);

    onAnalytics.mockClear();
    btn.updateOptions({ url: "" });

    expect(btn.modal.querySelectorAll(".social-share-qr-panel")).toHaveLength(0);
    expect(btn._qrPanel).toBeNull();
    expect(onAnalytics).toHaveBeenCalledTimes(1);
    expect(onAnalytics).toHaveBeenCalledWith(
      expect.objectContaining({
        eventName: "social_share_error",
        interactionType: "error",
        platform: "qrcode",
      })
    );
  });

  it("renders custom qrScanTitle and qrDownload labels on initial render and cleans leftover panels", async () => {
    window.qrcode = createMockQRGenerator();
    mockCanvas2D();

    const btn = createQRShare({
      labels: { qrScanTitle: "Custom Scan", qrDownload: "Custom Save" },
    });
    btn.openModal();

    const strayPanel = document.createElement("div");
    strayPanel.className = "social-share-qr-panel";
    btn.modal.querySelector(".social-share-modal-content").appendChild(strayPanel);

    btn.share("qrcode");
    await flushPromises();

    const panels = btn.modal.querySelectorAll(".social-share-qr-panel");
    expect(panels).toHaveLength(1);
    expect(panels[0]).not.toBe(strayPanel);
    expect(panels[0].querySelector("h4").textContent).toBe("Custom Scan");
    expect(panels[0].querySelector(".social-share-qr-download").textContent).toBe("Custom Save");
  });
});

describe("QR extension - Group B: Rendering Error Handling", () => {
  it.each([
    ["empty URL", { url: "" }],
    ["whitespace URL", { url: "   " }],
    ["invalid URL", { url: "not-a-valid-url" }],
    ["unsafe protocol URL", { url: "javascript:alert(1)" }],
    ["non-string URL", { url: null }],
  ])("emits social_share_error once for %s and skips success/onShare", async (_name, opts) => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    window.qrcode = createMockQRGenerator();
    mockCanvas2D();

    const onAnalytics = vi.fn();
    const onShare = vi.fn();
    const btn = createQRShare({ onAnalytics, onShare });
    btn.openModal();
    btn.options.url = opts.url;

    btn.share("qrcode");
    await flushPromises();

    const events = onAnalytics.mock.calls.map((c) => c[0]);
    const errors = events.filter((e) => e.eventName === "social_share_error");
    const successes = events.filter((e) => e.eventName === "social_share_success");

    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatchObject({
      eventName: "social_share_error",
      interactionType: "error",
      platform: "qrcode",
      errorMessage: expect.any(String),
    });
    expect(successes).toHaveLength(0);
    expect(onShare).not.toHaveBeenCalled();
    expect(btn.modal.querySelector(".social-share-qr-panel")).toBeNull();

    const qrBtn = btn.modal.querySelector('[data-platform="qrcode"]');
    expect(qrBtn.disabled).toBe(false);
    expect(qrBtn.hasAttribute("aria-busy")).toBe(false);
  });

  it("emits social_share_error once when qr.addData() throws", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    window.qrcode = createMockQRGenerator({
      onAddData: () => {
        throw new Error("Invalid QR payload");
      },
    });
    mockCanvas2D();

    const onAnalytics = vi.fn();
    const onShare = vi.fn();
    const btn = createQRShare({ onAnalytics, onShare });
    btn.openModal();

    btn.share("qrcode");
    await flushPromises();

    const errors = onAnalytics.mock.calls
      .map((c) => c[0])
      .filter((e) => e.eventName === "social_share_error");
    expect(errors).toHaveLength(1);
    expect(errors[0].errorMessage).toContain("Invalid QR payload");
    expect(onShare).not.toHaveBeenCalled();
    expect(btn.modal.querySelector(".social-share-qr-panel")).toBeNull();
  });

  it("emits social_share_error once on QR capacity overflow in qr.make()", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    window.qrcode = createMockQRGenerator({
      onMake: () => {
        throw new Error("code length overflow. (24000>2334)");
      },
    });
    mockCanvas2D();

    const onAnalytics = vi.fn();
    const onShare = vi.fn();
    const btn = createQRShare({
      url: "https://example.org/" + "a".repeat(5000),
      onAnalytics,
      onShare,
    });
    btn.openModal();

    btn.share("qrcode");
    await flushPromises();

    const events = onAnalytics.mock.calls.map((c) => c[0]);
    expect(events.filter((e) => e.eventName === "social_share_error")).toHaveLength(1);
    expect(events.find((e) => e.eventName === "social_share_error").errorMessage).toContain(
      "overflow"
    );
    expect(events.filter((e) => e.eventName === "social_share_success")).toHaveLength(0);
    expect(onShare).not.toHaveBeenCalled();
    expect(btn.modal.querySelector(".social-share-qr-panel")).toBeNull();
  });

  it("emits social_share_error once when window.qrcode is not a function or returns invalid object", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    mockCanvas2D();

    const onAnalytics = vi.fn();
    const onShare = vi.fn();
    const btn = createQRShare({ onAnalytics, onShare });
    btn.openModal();

    window.qrcode = { invalid: true };
    expect(btn.renderQRPanel()).toBe(false);

    window.qrcode = () => ({ bad: true });
    expect(btn.renderQRPanel()).toBe(false);

    window.qrcode = createMockQRGenerator({ moduleCount: 0 });
    expect(btn.renderQRPanel()).toBe(false);

    const errors = onAnalytics.mock.calls
      .map((c) => c[0])
      .filter((e) => e.eventName === "social_share_error");
    expect(errors).toHaveLength(3);
    expect(onShare).not.toHaveBeenCalled();
    expect(btn.modal.querySelector(".social-share-qr-panel")).toBeNull();
  });

  it("emits social_share_error once when canvas 2D context is unavailable", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    window.qrcode = createMockQRGenerator();
    mockCanvas2D(null);

    const onAnalytics = vi.fn();
    const onShare = vi.fn();
    const btn = createQRShare({ onAnalytics, onShare });
    btn.openModal();

    btn.share("qrcode");
    await flushPromises();

    const events = onAnalytics.mock.calls.map((c) => c[0]);
    const errors = events.filter((e) => e.eventName === "social_share_error");
    expect(errors).toHaveLength(1);
    expect(errors[0].errorMessage).toContain("Canvas 2D context");
    expect(events.filter((e) => e.eventName === "social_share_success")).toHaveLength(0);
    expect(onShare).not.toHaveBeenCalled();
    expect(btn.modal.querySelector(".social-share-qr-panel")).toBeNull();
  });

  it("emits social_share_error once when canvas rendering throws", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    window.qrcode = createMockQRGenerator();
    const failingCtx = {
      fillStyle: "",
      fillRect: vi.fn(() => {
        throw new Error("Canvas draw failed");
      }),
    };
    mockCanvas2D(failingCtx);

    const onAnalytics = vi.fn();
    const onShare = vi.fn();
    const btn = createQRShare({ onAnalytics, onShare });
    btn.openModal();

    btn.share("qrcode");
    await flushPromises();

    const events = onAnalytics.mock.calls.map((c) => c[0]);
    const errors = events.filter((e) => e.eventName === "social_share_error");
    expect(errors).toHaveLength(1);
    expect(errors[0].errorMessage).toContain("Canvas draw failed");
    expect(events.filter((e) => e.eventName === "social_share_success")).toHaveLength(0);
    expect(onShare).not.toHaveBeenCalled();
    expect(btn.modal.querySelector(".social-share-qr-panel")).toBeNull();
  });
});

describe("QR extension - Group C: CDN Script Loader & Promise Lifecycle", () => {
  it("loads script from CDN once, verifies window.qrcode, and reuses resolved promise", async () => {
    mockCanvas2D();
    const onShare = vi.fn();
    const onAnalytics = vi.fn();
    const btn = createQRShare({ onShare, onAnalytics });
    btn.openModal();

    btn.share("qrcode");
    const scripts = document.head.querySelectorAll('script[src*="qrcode-generator"]');
    expect(scripts).toHaveLength(1);

    window.qrcode = createMockQRGenerator();
    scripts[0].onload();
    await flushPromises();

    expect(btn.modal.querySelector(".social-share-qr-panel")).not.toBeNull();
    expect(onShare).toHaveBeenCalledWith("qrcode", "https://example.org/page-a");

    // Second call reuses loaded generator without appending a second script
    const p1 = SocialShareButton._getQRCodeGenerator();
    const p2 = SocialShareButton._getQRCodeGenerator();
    expect(p1).toBe(p2);
    expect(document.head.querySelectorAll('script[src*="qrcode-generator"]')).toHaveLength(1);
  });

  it("removes failed script on onerror, emits error once, and allows retry", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    mockCanvas2D();

    const onAnalytics = vi.fn();
    const onShare = vi.fn();
    const btn = createQRShare({ onAnalytics, onShare });
    btn.openModal();

    btn.share("qrcode");
    const firstScript = document.head.querySelector('script[src*="qrcode-generator"]');
    expect(firstScript).not.toBeNull();

    firstScript.onerror();
    await flushPromises();

    expect(document.head.querySelector('script[src*="qrcode-generator"]')).toBeNull();
    const errors = onAnalytics.mock.calls
      .map((c) => c[0])
      .filter((e) => e.eventName === "social_share_error");
    expect(errors).toHaveLength(1);
    expect(errors[0].errorMessage).toContain("CDN load failed");
    expect(onShare).not.toHaveBeenCalled();

    const qrBtn = btn.modal.querySelector('[data-platform="qrcode"]');
    expect(qrBtn.disabled).toBe(false);

    // Retry succeeds
    onAnalytics.mockClear();
    btn.share("qrcode");
    const retryScript = document.head.querySelector('script[src*="qrcode-generator"]');
    expect(retryScript).not.toBeNull();
    expect(retryScript).not.toBe(firstScript);

    window.qrcode = createMockQRGenerator();
    retryScript.onload();
    await flushPromises();

    expect(btn.modal.querySelector(".social-share-qr-panel")).not.toBeNull();
    expect(onShare).toHaveBeenCalledWith("qrcode", "https://example.org/page-a");
    expect(
      onAnalytics.mock.calls.map((c) => c[0]).filter((e) => e.eventName === "social_share_success")
    ).toHaveLength(1);
  });

  it("rejects and removes script when onload fires without defining window.qrcode, then allows retry", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    mockCanvas2D();

    const onAnalytics = vi.fn();
    const onShare = vi.fn();
    const btn = createQRShare({ onAnalytics, onShare });
    btn.openModal();

    btn.share("qrcode");
    const invalidScript = document.head.querySelector('script[src*="qrcode-generator"]');
    expect(invalidScript).not.toBeNull();

    // Script loads without defining window.qrcode
    invalidScript.onload();
    await flushPromises();

    expect(document.head.querySelector('script[src*="qrcode-generator"]')).toBeNull();
    const errors = onAnalytics.mock.calls
      .map((c) => c[0])
      .filter((e) => e.eventName === "social_share_error");
    expect(errors).toHaveLength(1);
    expect(errors[0].errorMessage).toContain("window.qrcode");
    expect(onShare).not.toHaveBeenCalled();

    // Loader promise was reset so a subsequent call injects a new script
    btn.share("qrcode");
    const secondScript = document.head.querySelector('script[src*="qrcode-generator"]');
    expect(secondScript).not.toBeNull();

    window.qrcode = createMockQRGenerator();
    secondScript.onload();
    await flushPromises();

    expect(btn.modal.querySelector(".social-share-qr-panel")).not.toBeNull();
  });

  it("shares a single loading promise and script across concurrent requests", async () => {
    mockCanvas2D();
    const c2 = document.createElement("div");
    document.body.appendChild(c2);

    const btn1 = createQRShare({ url: "https://one.example.org" });
    const btn2 = new SocialShareButton({
      container: c2,
      url: "https://two.example.org",
      platforms: ["qrcode"],
    });
    btn1.openModal();
    btn2.openModal();

    const p1 = SocialShareButton._getQRCodeGenerator();
    const p2 = SocialShareButton._getQRCodeGenerator();
    expect(p1).toBe(p2);

    btn1.share("qrcode");
    btn2.share("qrcode");

    expect(document.head.querySelectorAll('script[src*="qrcode-generator"]')).toHaveLength(1);

    window.qrcode = createMockQRGenerator();
    document.head.querySelector('script[src*="qrcode-generator"]').onload();
    await flushPromises();

    expect(btn1.modal.querySelector(".social-share-qr-panel")).not.toBeNull();
    expect(btn2.modal.querySelector(".social-share-qr-panel")).not.toBeNull();
  });

  it("resets loader state when head.appendChild throws synchronously and handles superseded clicks", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    mockCanvas2D();

    const onAnalytics = vi.fn();
    const btn = createQRShare({ onAnalytics });
    btn.openModal();

    const appendSpy = vi.spyOn(document.head, "appendChild").mockImplementationOnce(() => {
      throw new Error("DOM append blocked");
    });

    btn.share("qrcode");
    await flushPromises();

    expect(appendSpy).toHaveBeenCalledTimes(1);
    expect(
      onAnalytics.mock.calls.map((c) => c[0]).filter((e) => e.eventName === "social_share_error")
    ).toHaveLength(1);

    // Subsequent click retries and rapid second click supersedes the first request token
    onAnalytics.mockClear();
    btn.share("qrcode");
    btn.share("qrcode");

    window.qrcode = createMockQRGenerator();
    document.head.querySelector('script[src*="qrcode-generator"]').onload();
    await flushPromises();

    expect(btn.modal.querySelectorAll(".social-share-qr-panel")).toHaveLength(1);
    expect(
      onAnalytics.mock.calls.map((c) => c[0]).filter((e) => e.eventName === "social_share_success")
    ).toHaveLength(1);
  });
});

describe("QR extension - Group D: Destroy Lifecycle and Async Races", () => {
  it("prevents DOM mutations, analytics events, and callbacks when destroyed during CDN loading", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    mockCanvas2D();

    const onAnalytics = vi.fn();
    const onShare = vi.fn();
    const btn = createQRShare({ onAnalytics, onShare });
    btn.openModal();

    const detachedModal = btn.modal;
    const detachedQrBtn = detachedModal.querySelector('[data-platform="qrcode"]');

    btn.share("qrcode");
    onAnalytics.mockClear();

    const pendingScript = document.head.querySelector('script[src*="qrcode-generator"]');
    expect(pendingScript).not.toBeNull();

    btn.destroy();
    expect(btn.isDestroyed).toBe(true);
    expect(btn.modal).toBeNull();
    const htmlSnapshotAfterDestroy = detachedModal.innerHTML;

    // Now resolve the CDN load after destruction
    window.qrcode = createMockQRGenerator();
    pendingScript.onload();
    await flushPromises();

    expect(detachedModal.querySelector(".social-share-qr-panel")).toBeNull();
    expect(detachedModal.innerHTML).toBe(htmlSnapshotAfterDestroy);
    expect(onAnalytics).not.toHaveBeenCalled();
    expect(onShare).not.toHaveBeenCalled();
    // Button on detached modal should remain untouched during/after destroy
    expect(detachedQrBtn.disabled).toBe(true);
  });

  it("prevents post-destroy error analytics when CDN fails after destroy", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const onAnalytics = vi.fn();
    const btn = createQRShare({ onAnalytics });
    btn.openModal();

    btn.share("qrcode");
    onAnalytics.mockClear();

    const pendingScript = document.head.querySelector('script[src*="qrcode-generator"]');
    btn.destroy();

    pendingScript.onerror();
    await flushPromises();

    expect(onAnalytics).not.toHaveBeenCalled();
  });

  it("cleans up panel, download listener, and all QR references on destroy and is idempotent", async () => {
    window.qrcode = createMockQRGenerator();
    mockCanvas2D();

    const btn = createQRShare();
    btn.openModal();
    btn.share("qrcode");
    await flushPromises();

    const panel = btn._qrPanel;
    const downloadBtn = btn._qrDownloadBtn;
    const downloadHandler = btn._qrDownloadHandler;

    expect(panel).not.toBeNull();
    expect(downloadBtn).not.toBeNull();
    expect(downloadHandler).toBeTypeOf("function");

    const removeListenerSpy = vi.spyOn(downloadBtn, "removeEventListener");

    btn.destroy();

    expect(removeListenerSpy).toHaveBeenCalledWith("click", downloadHandler);
    expect(panel.parentNode).toBeNull();
    expect(btn._qrPanel).toBeNull();
    expect(btn._qrDownloadBtn).toBeNull();
    expect(btn._qrDownloadHandler).toBeNull();
    expect(btn._qrRenderedUrl).toBeNull();
    expect(btn.listeners).toEqual([]);

    // Repeated destroy and post-destroy calls are safe no-ops
    expect(() => {
      downloadHandler();
      btn.destroy();
      btn.share("qrcode");
      btn.updateOptions({ url: "https://other.org" });
      btn._emit("social_share_click", "share", { platform: "qrcode" });
    }).not.toThrow();
  });

  it("cancels pending QR render and restores button state when modal closes during CDN loading", async () => {
    mockCanvas2D();
    const onAnalytics = vi.fn();
    const onShare = vi.fn();
    const btn = createQRShare({ onAnalytics, onShare });
    btn.openModal();

    btn.share("qrcode");
    const qrBtn = btn.modal.querySelector('[data-platform="qrcode"]');
    expect(qrBtn.disabled).toBe(true);
    expect(qrBtn.getAttribute("aria-busy")).toBe("true");

    onAnalytics.mockClear();
    btn.closeModal();

    // Button state is restored immediately on close so reopening leaves it usable
    expect(qrBtn.disabled).toBe(false);
    expect(qrBtn.hasAttribute("aria-busy")).toBe(false);
    expect(onAnalytics).toHaveBeenCalledTimes(1);
    expect(onAnalytics).toHaveBeenCalledWith(
      expect.objectContaining({ eventName: "social_share_popup_close" })
    );

    // Resolving CDN after modal closed does not insert panel or emit success/error
    onAnalytics.mockClear();
    window.qrcode = createMockQRGenerator();
    document.head.querySelector('script[src*="qrcode-generator"]').onload();
    await flushPromises();

    expect(btn.modal.querySelector(".social-share-qr-panel")).toBeNull();
    expect(onAnalytics).not.toHaveBeenCalled();
    expect(onShare).not.toHaveBeenCalled();
  });
});

describe("QR extension - Group E: Regression", () => {
  it("downloads QR PNG exactly once per click without duplicate click handlers", async () => {
    window.qrcode = createMockQRGenerator();
    mockCanvas2D();

    const anchorClickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});

    const btn = createQRShare();
    btn.openModal();
    btn.share("qrcode");
    await flushPromises();

    const downloadBtn = btn.modal.querySelector(".social-share-qr-download");
    downloadBtn.click();

    expect(anchorClickSpy).toHaveBeenCalledTimes(1);
  });

  it("preserves standard platform sharing and analytics alongside QR extension", async () => {
    const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);
    const onAnalytics = vi.fn();
    const btn = createQRShare({ onAnalytics });
    btn.openModal();

    btn.share("twitter");

    expect(openSpy).toHaveBeenCalledTimes(1);
    expect(onAnalytics).toHaveBeenCalledWith(
      expect.objectContaining({
        eventName: "social_share_success",
        platform: "twitter",
      })
    );
  });

  it("handles missing platforms row, non-Error throws, and missing modal cleanly", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    window.qrcode = createMockQRGenerator({
      onAddData: () => {
        throw "string failure";
      },
    });
    mockCanvas2D();

    const onAnalytics = vi.fn();
    const btn = createQRShare({ onAnalytics });
    btn.openModal();

    expect(btn.renderQRPanel()).toBe(false);
    expect(onAnalytics).toHaveBeenCalledWith(
      expect.objectContaining({
        eventName: "social_share_error",
        errorMessage: "Failed to render QR code",
      })
    );

    // Fallback insertion into .social-share-modal-content when .social-share-platforms is absent
    window.qrcode = createMockQRGenerator();
    btn.modal.querySelector(".social-share-platforms").remove();
    expect(btn.renderQRPanel()).toBe(true);
    expect(
      btn.modal.querySelector(".social-share-modal-content .social-share-qr-panel")
    ).not.toBeNull();

    // Missing modal guards
    btn.modal.remove();
    btn.modal = null;
    expect(btn.renderQRPanel()).toBe(false);
    btn.share("qrcode");
    await flushPromises();
  });
});
