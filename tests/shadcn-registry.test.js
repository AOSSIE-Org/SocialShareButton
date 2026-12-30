import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import * as React from "react";
import { createRoot } from "react-dom/client";
import { ShareButton } from "../registry/share-button.tsx";

const readJson = (path) => JSON.parse(readFileSync(resolve(path), "utf8"));

describe("registry.json", () => {
  const { items } = readJson("registry.json");
  const pkg = readJson("package.json");

  it("lists only files that exist", () => {
    const paths = items.flatMap((item) => item.files.map((file) => file.path));
    expect(paths).toContain("registry/share-button.tsx");
    expect(paths.filter((path) => !existsSync(resolve(path)))).toEqual([]);
  });

  it("installs this package, in its current major version", () => {
    const major = pkg.version.split(".")[0];
    const { dependencies } = items.find((item) => item.name === "share-button");
    expect(dependencies).toHaveLength(1);
    expect(dependencies[0].startsWith(`${pkg.name}@^${major}.`)).toBe(true);
  });
});

describe("ShareButton from the registry", () => {
  let host;
  let root;

  const act = React.act;
  const render = (props) => act(async () => root.render(React.createElement(ShareButton, props)));
  const trigger = () => host.querySelector("button");
  const dialogs = () => [...document.querySelectorAll(".social-share-modal-overlay")];
  const click = () =>
    act(async () => {
      trigger().click();
      await vi.advanceTimersByTimeAsync(10);
    });

  beforeAll(() => {
    // React only allows act() when this flag is set
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  });

  beforeEach(() => {
    vi.useFakeTimers();
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    host.remove();
    document.documentElement.classList.remove("dark");
    vi.useRealTimers();
  });

  it("renders the project's own button, and no dialog until it is clicked", async () => {
    await render({ variant: "outline" });
    expect(trigger().dataset.variant).toBe("outline");
    expect(trigger().type).toBe("button");
    expect(trigger().textContent).toBe("Share");
    expect(document.querySelector(".social-share-btn")).toBeNull();
    expect(dialogs()).toHaveLength(0);
  });

  it("replaces the icon and text with its children", async () => {
    await render({ children: "Send" });
    expect(trigger().innerHTML).toBe("Send");
  });

  it("shares the current page by default", async () => {
    await render();
    await click();
    expect(dialogs()[0].classList.contains("active")).toBe(true);
    expect(dialogs()[0].querySelector("input").value).toBe(window.location.href);
  });

  it("passes the share options on to the library", async () => {
    const onCopy = vi.fn();
    await render({
      share: { url: "https://example.org/post", platforms: ["email", "linkedin"], onCopy },
    });
    await click();
    const [dialog] = dialogs();
    const platforms = [...dialog.querySelectorAll("[data-platform]")].map(
      (button) => button.dataset.platform
    );
    expect(platforms).toEqual(["email", "linkedin"]);
    expect(dialog.querySelector("input").value).toBe("https://example.org/post");
    expect(trigger()._socialShareButtonInstance.options.onCopy).toBe(onCopy);
  });

  it("follows the page's theme at each click, unless a theme is given", async () => {
    await render();
    await click();
    expect(dialogs()[0].classList.contains("light")).toBe(true);

    document.documentElement.classList.add("dark");
    await click();
    expect(dialogs()).toHaveLength(1);
    expect(dialogs()[0].classList.contains("dark")).toBe(true);

    await render({ share: { theme: "light" } });
    await click();
    expect(dialogs()[0].classList.contains("light")).toBe(true);
  });

  it("removes an open dialog and the scroll lock on unmount", async () => {
    await render();
    await click();
    expect(document.body.style.overflow).toBe("hidden");
    await act(async () => root.unmount());
    expect(dialogs()).toHaveLength(0);
    expect(document.body.style.overflow).toBe("");
    root = createRoot(host);
  });
});
