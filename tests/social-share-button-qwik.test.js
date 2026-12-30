import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from "vitest";
import { getPlatform, jsx, render, setPlatform } from "@builder.io/qwik";
import { SocialShareButton as QwikShareButton } from "../src/social-share-button-qwik.tsx";

const FIXED = { url: "https://example.org/fixed", title: "Fixed title" };

let host;
let mounted;
let originalUrl;
let originalTitle;

beforeAll(async () => {
  await import("../src/social-share-button.js");
  // Qwik takes jsdom for a server, where it does not run the task that creates the button
  setPlatform({ ...getPlatform(), isServer: false });
});

describe("Qwik wrapper", () => {
  const button = () => host.querySelector(".social-share-btn");
  const instance = () => button().parentElement._socialShareButtonInstance;
  const shared = () => ({ url: instance().options.url, title: instance().options.title });
  const currentPage = () => ({ url: window.location.href, title: document.title });

  async function mount(props = {}) {
    const rendering = render(host, jsx(QwikShareButton, props));
    await vi.advanceTimersByTimeAsync(50);
    mounted = await rendering;
    await vi.advanceTimersByTimeAsync(50);
  }

  async function navigate(path, title) {
    window.history.pushState({}, "", path);
    document.title = title;
    await vi.advanceTimersByTimeAsync(60); // the library reads the new page 50 ms after a route change
  }

  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(console, "debug").mockImplementation(() => {}); // Qwik logs its render stats
    originalUrl = window.location.href;
    originalTitle = document.title;
    document.title = "First page";
    host = document.createElement("div");
    document.body.appendChild(host);
  });

  afterEach(() => {
    mounted?.cleanup();
    mounted = undefined;
    host.remove();
    window.history.replaceState({}, "", originalUrl);
    document.title = originalTitle;
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("follows navigation when url and title are not set", async () => {
    await mount();
    expect(shared()).toEqual(currentPage());

    await navigate("/article", "Article");
    expect(shared()).toEqual({ url: window.location.href, title: "Article" });
    expect(document.querySelector(".social-share-link-input input").value).toBe(
      window.location.href
    );
  });

  it("keeps a given url and title after navigation", async () => {
    await mount(FIXED);
    await navigate("/elsewhere", "Elsewhere");
    expect(shared()).toEqual(FIXED);
  });

  it("passes the other props on to the library", async () => {
    const props = {
      description: "About this page",
      hashtags: ["aossie"],
      via: "aossie",
      platforms: ["reddit"],
      theme: "light",
      buttonText: "Send",
      customClass: "mine",
      buttonStyle: "primary",
      modalPosition: "bottom",
      modalStyle: "preview",
      preview: { text: "One answer" },
    };
    await mount(props);
    expect(instance().options).toMatchObject(props);
    expect(button().textContent.trim()).toBe("Send");

    instance().openModal();
    expect(document.querySelector(".social-share-preview").textContent).toBe("One answer");
  });

  it("removes the button and the popup on unmount", async () => {
    await mount();
    mounted.cleanup();
    mounted = undefined;
    expect(button()).toBeNull();
    expect(document.querySelector(".social-share-modal-overlay")).toBeNull();
  });

  it("renders without the library", async () => {
    const SocialShareButton = window.SocialShareButton;
    delete window.SocialShareButton;
    await mount();
    window.SocialShareButton = SocialShareButton;
    expect(host.querySelector(".qwik-social-share-wrapper")).not.toBeNull();
    expect(button()).toBeNull();
  });
});
