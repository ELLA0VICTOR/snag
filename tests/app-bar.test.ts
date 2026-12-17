import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { AppBar } from "../components/app/AppBar";

describe("app navigation", () => {
  it.each([false, true])("links the Snag mark to the landing page with an active search of %s", active => {
    const html = renderToStaticMarkup(createElement(AppBar, {
      active, followUps: active, newSearch: vi.fn(), onSearch: vi.fn(),
    }));

    expect(html).toMatch(/<a(?=[^>]*aria-label="Snag home")(?=[^>]*href="\/")[^>]*>/);
    expect(html.includes('aria-label="New search"')).toBe(active);
  });
});
