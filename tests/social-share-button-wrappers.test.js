import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from "vitest";
import * as React from "react";
import { createRoot } from "react-dom/client";
import * as Preact from "preact";
import { act as preactAct } from "preact/test-utils";
import ReactShareButton from "../src/social-share-button-react.jsx";
import PreactShareButton from "../src/social-share-button-preact.jsx";

const reactAdapter = {
  act: React.act,
  createRoot,
  element: (props) => React.createElement(ReactShareButton, props),
};

const preactAdapter = {
  act: preactAct,
  createRoot: (host) => ({
    render: (element) => Preact.render(element, host),
    unmount: () => Preact.render(null, host),
  }),
  element: (props) => Preact.h(PreactShareButton, props),
};

const FIXED = { url: "https://example.org/fixed", title: "Fixed title" };

/** @type {any} */
let SocialShareButton;
let originalUrl;
let originalTitle;

beforeAll(async () => {
  // React only allows act() when this flag is set
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  await import("../src/social-share-button.js");
  SocialShareButton = window.SocialShareButton;
});

describe.each([
  ["React", reactAdapter],
  ["Preact", preactAdapter],
])("%s wrapper", (_name, { act, createRoot: createWrapperRoot, element }) => {
  let host;
  let root;

  const render = (props = {}) => act(async () => root.render(element(props)));
  const advance = (ms) => act(async () => vi.advanceTimersByTimeAsync(ms));
  const instance = () => host.firstElementChild._socialShareButtonInstance;
  const shared = () => ({ url: instance().options.url, title: instance().options.title });
  const currentPage = () => ({ url: window.location.href, title: document.title });
  const urlField = () => document.querySelector(".social-share-link-input input").value;

  /** Client-side navigation that does not re-render the wrapper. */
  async function navigate(path, title) {
    window.history.pushState({}, "", path);
    document.title = title;
    await advance(60); // the library reads the new page 50 ms after a route change
  }

  beforeEach(() => {
    vi.useFakeTimers();
    originalUrl = window.location.href;
    originalTitle = document.title;
    document.title = "First page";
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createWrapperRoot(host);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    host.remove();
    window.SocialShareButton = SocialShareButton;
    window.history.replaceState({}, "", originalUrl);
    document.title = originalTitle;
    vi.useRealTimers();
  });

  const renderedPlatforms = () =>
    Array.from(
      instance().modal.querySelectorAll("[data-platform]"),
      (node) => node.dataset.platform
    );

  it("replaces the rendered platform list and cleans up the old modal", async () => {
    await render({ platforms: ["email"] });
    const old = instance();
    const modal = old.modal;
    old.openModal();
    await render({ platforms: ["linkedin", "twitter"], ...FIXED });
    expect(renderedPlatforms()).toEqual(["linkedin", "twitter"]);
    expect(shared()).toEqual(FIXED);
    expect(modal.isConnected).toBe(false);
    expect(SocialShareButton.instances.has(old)).toBe(false);
    expect(document.body.style.overflow).toBe("");
    expect(host.querySelectorAll(".social-share-btn")).toHaveLength(1);
  });

  it("keeps the popup for equivalent arrays and respects platform order", async () => {
    await render({ platforms: ["email", "linkedin"] });
    const old = instance();
    old.openModal();
    await render({ platforms: ["email", "linkedin"], title: "New title" });
    expect(instance()).toBe(old);
    expect(instance().isModalOpen).toBe(true);
    await render({ platforms: ["linkedin", "email"] });
    expect(renderedPlatforms()).toEqual(["linkedin", "email"]);
  });

  it("follows navigation when url and title are not set", async () => {
    await render();
    expect(shared()).toEqual(currentPage());

    await navigate("/article", "Article");
    expect(shared()).toEqual({ url: window.location.href, title: "Article" });
    expect(urlField()).toBe(window.location.href);
  });

  it("keeps following navigation after an unrelated prop changes", async () => {
    await render();
    await render({ description: "New" });
    expect(instance().options.description).toBe("New");

    await navigate("/after-update", "After update");
    expect(shared()).toEqual(currentPage());
  });

  it("keeps a given url and title after navigation and updates", async () => {
    await render(FIXED);
    await navigate("/elsewhere", "Elsewhere");
    await render({ ...FIXED, via: "aossie" });
    expect(shared()).toEqual(FIXED);
  });

  it("shares the new url and title when the props change", async () => {
    await render(FIXED);
    const next = { url: "https://example.org/next", title: "Next title" };
    await render(next);
    expect(shared()).toEqual(next);
    expect(urlField()).toBe(next.url);
  });

  it("goes back to following the page when url and title are removed", async () => {
    await render(FIXED);
    await render();
    expect(shared()).toEqual(currentPage());

    await navigate("/after-removal", "After removal");
    expect(shared()).toEqual(currentPage());
  });

  it("stops following the page when url and title are added", async () => {
    await render();
    await render(FIXED);
    await navigate("/after-adding", "After adding");
    expect(shared()).toEqual(FIXED);
  });

  it.each([[null], [""]])("treats %j as not set", async (empty) => {
    await render({ url: empty, title: empty });
    await render({ url: empty, title: empty, via: "aossie" });
    expect(shared()).toEqual(currentPage());
  });

  it("picks up a title that was set late, when the other props keep their references", async () => {
    const props = { hashtags: [], platforms: ["reddit"], analyticsPlugins: [] };
    await render(props);
    document.title = "Loaded later";
    await render(props);
    expect(instance().options.title).toBe("Loaded later");
  });

  it("keeps an open popup open when url is added or removed", async () => {
    await render();
    const button = instance();
    button.openModal();
    await advance(10);

    await render(FIXED);
    await render();
    expect(instance()).toBe(button);
    expect(button.isModalOpen).toBe(true);
    expect(document.body.style.overflow).toBe("hidden");
  });

  it("shows the preview modal and redraws it while open only when its content changes", async () => {
    const withText = (text) => ({ ...FIXED, modalStyle: "preview", preview: { text } });
    await render(withText("First answer"));
    instance().openModal();
    await advance(10);
    const card = document.querySelector(".social-share-preview");
    const drawn = card.firstChild;
    expect(card.textContent).toBe("First answer");

    await render(withText("First answer")); // the same content in a new object
    expect(card.firstChild).toBe(drawn);

    await render(withText("Second answer"));
    expect(card.textContent).toBe("Second answer");
  });

  it("passes the message on, and updates it on the same button", async () => {
    await render({ message: "First" });
    const button = instance();
    expect(button.options.message).toBe("First");

    await render({ message: { email: "Second" } });
    expect(instance()).toBe(button);
    expect(button.options.message).toEqual({ email: "Second" });
  });

  it("removes the button, the popup and the scroll lock on unmount", async () => {
    await render();
    instance().openModal();
    await advance(10);
    await act(async () => root.unmount());
    expect(document.querySelector(".social-share-btn")).toBeNull();
    expect(document.querySelector(".social-share-modal-overlay")).toBeNull();
    expect(document.body.style.overflow).toBe("");
    root = createWrapperRoot(host);
  });

  it("renders without the library", async () => {
    delete window.SocialShareButton;
    await render();
    expect(host.querySelector(".social-share-btn")).toBeNull();
  });
});

describe("Preact wrapper, library loaded after mount", () => {
  let host;

  beforeEach(() => {
    vi.useFakeTimers();
    delete window.SocialShareButton;
    host = document.createElement("div");
    document.body.appendChild(host);
  });

  afterEach(async () => {
    await preactAct(async () => Preact.render(null, host));
    host.remove();
    window.SocialShareButton = SocialShareButton;
    vi.useRealTimers();
  });

  it("creates the button with the latest props once the library is available", async () => {
    await preactAct(async () => Preact.render(preactAdapter.element(), host));
    await preactAct(async () => Preact.render(preactAdapter.element(FIXED), host));
    window.SocialShareButton = SocialShareButton;
    await preactAct(async () => vi.advanceTimersByTimeAsync(100));
    expect(host.firstElementChild._socialShareButtonInstance.options).toMatchObject(FIXED);
  });

  it("stops waiting for the library after 30 seconds", async () => {
    await preactAct(async () => Preact.render(preactAdapter.element(), host));
    expect(vi.getTimerCount()).toBeGreaterThan(0);
    await preactAct(async () => vi.advanceTimersByTimeAsync(30_000));
    expect(vi.getTimerCount()).toBe(0);
  });
});
