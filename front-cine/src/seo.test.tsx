import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Link, MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import { detailPath, useRoutePage } from "./seo";

function Navigation() {
  useRoutePage();
  return <Link to="/login">Connexion</Link>;
}

it("replaces public metadata when navigating to a private view", async () => {
  const film = detailPath("film", 42, "Été à Noël");
  expect(film).toBe("/film/42-ete-a-noel");
  vi.stubGlobal("fetch", vi.fn(async (url: string) => {
    const path = new URL(url, location.origin).searchParams.get("path");
    const index = path === film;
    return { json: async () => ({
      status: 200, path, index, url: "https://tvcozri.watercode.dev" + path,
      name: "TVCozri", title: index ? "Été à Noël" : "Connexion", type: "website",
      description: "Description", image: "https://example.org/poster.jpg",
      crumbs: [], schema: index ? [{"@type":"Movie", name:"</script>"}] : [],
    }) };
  }));
  try {
    render(<MemoryRouter initialEntries={[film + "?utm_source=test"]}><Navigation /></MemoryRouter>);
    await waitFor(() => expect(document.title).toBe("Été à Noël"));
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute("href"))
      .toBe("https://tvcozri.watercode.dev" + film);
    const schema = document.querySelector('script[type="application/ld+json"]')?.textContent;
    expect(schema).toContain("\\u003c/script>");
    fireEvent.click(screen.getByRole("link"));
    await waitFor(() => expect(document.title).toBe("Connexion"));
    expect(document.querySelector('link[rel="canonical"], script[type="application/ld+json"]')).toBeNull();
    expect(document.querySelector('meta[name="robots"]')?.getAttribute("content")).toBe("noindex, nofollow");
  } finally {
    vi.unstubAllGlobals();
    document.head.querySelectorAll("[data-seo]").forEach(node => node.remove());
  }
});
