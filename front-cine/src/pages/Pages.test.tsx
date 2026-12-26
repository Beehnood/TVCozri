import {MemoryRouter} from "react-router-dom";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Collection } from "./Collection";
import { Home } from "./Home";
import { Login_page } from "./Login_page";
import { Register_page } from "./Register_page";
import { UserProfile } from "./UserProfile";
import { BlogsList_page } from "./Blogs-Pages/Blogs";
import { CreateBlog_page } from "./Blogs-Pages/CreateBlog_page";
import { FilmProduit_page } from "./Films-Pages/FilmProduit_page";
import { Film_page } from "./Films-Pages/Films_page";

vi.mock("../layouts/MainLayout", () => ({
  MainLayout: ({ children }: { children: React.ReactNode }) => <main data-testid="layout">{children}</main>,
}));
vi.mock("../components/Collections", () => ({ default: () => <span>Collections</span> }));
vi.mock("../components/Films/FilmsNowPlaying", () => ({ FilmsNowPlaying: () => <span>Films actuels</span> }));
vi.mock("../components/Films/FilmsPopular", () => ({ FilmsPopular: () => <span>Films populaires</span> }));
vi.mock("../components/Blogs/BlogSection", () => ({ BlogSection: () => <span>Section blog</span> }));
vi.mock("../components/Login", () => ({ default: ({ isPage }: { isPage?: boolean }) => <span>Login {String(isPage)}</span> }));
vi.mock("../components/Register", () => ({ Register: ({ isPage }: { isPage?: boolean }) => <span>Register {String(isPage)}</span> }));
vi.mock("../components/Profile", () => ({ default: () => <span>Profil</span> }));
vi.mock("../components/Blogs/BlogList", () => ({ default: () => <span>Liste blogs</span> }));
vi.mock("../components/Blogs/CreateBlog", () => ({ CreateBlog: () => <span>Créer blog</span> }));
vi.mock("../components/Films/FilmProduit", () => ({ FilmProduit: () => <span>Produit film</span> }));

const auth = vi.hoisted(() => ({token: null as string | null}));
const get = vi.hoisted(() => vi.fn());
vi.mock("../contexts/AuthContext", () => ({useAuth: () => auth}));
vi.mock("../service/Http-service", () => ({api: {get}}));
vi.mock("../service/BlogService", () => ({BlogService:{getAll:async()=>[]}}));

describe("Pages", () => {
  it("filtre les films par envie et permet de réinitialiser la sélection", () => {
    render(<Home />, {wrapper: MemoryRouter});
    expect(screen.getByText("Se connecter pour tirer un film")).toHaveAttribute("href", "/login");
    expect(screen.queryByText("Tirer au sort")).toBeNull();
    expect(screen.getByText("Le journal")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Rire"));
    expect(screen.getByLabelText("Catégorie 1")).toHaveValue("35");
    fireEvent.click(screen.getByLabelText("Effacer les filtres"));
    expect(screen.getByLabelText("Catégorie 1")).toHaveValue("");
  });
  it("parcourt trois bandes-annonces et affiche une suggestion par tirage", async () => {
    const movies = Array.from({length:6}, (_, i) => ({id:i+1, title:"Film "+(i+1)}));
    vi.stubGlobal("fetch", async (url:string) => {
      const id = url.match(/movie\/(\d+)\/videos/)?.[1];
      const results = id ? [{site:"YouTube", type:"Trailer", key:"abcdefghij"+id}] : movies;
      return {ok:true, json:async () => ({results})};
    });
    auth.token = "test";
    get.mockResolvedValueOnce({data:{...movies[0], tries_left:1}})
      .mockResolvedValueOnce({data:{...movies[1], tries_left:0}});
    try {
      render(<Home />, {wrapper: MemoryRouter});
      await screen.findByTitle("Bande-annonce de Film 1");
      for (const id of [2,3,1]) {
        fireEvent.click(screen.getByLabelText("Film suivant"));
        expect(screen.getByTitle("Bande-annonce de Film "+id).getAttribute("src")).toContain("abcdefghij"+id);
      }
      const panel = within(screen.getByLabelText("Randomizing"));
      fireEvent.click(panel.getByText("Tirer au sort"));
      expect(await panel.findByRole("link")).toHaveTextContent("Film 1");
      fireEvent.click(panel.getByText("Relancer"));
      await panel.findByText("Film 2");
      expect(panel.getAllByRole("link")).toHaveLength(1);
      expect(panel.getByText("Relancer")).toBeDisabled();
    } finally {
      auth.token = null;
      vi.unstubAllGlobals();
    }
  });
  it.each([
    [Collection, "Collections"],
    [Login_page, "Login true"],
    [Register_page, "Register true"],
    [UserProfile, "Profil"],
    [BlogsList_page, "Liste blogs"],
    [CreateBlog_page, "Créer blog"],
    [FilmProduit_page, "Produit film"],
    [Film_page, "Films populaires"],
  ])("rend la page dans le layout principal", (Page, expectedContent) => {
    vi.spyOn(console, "log").mockImplementation(() => undefined);
    render(<Page />, {wrapper: MemoryRouter});
    expect(screen.getByTestId("layout")).toBeInTheDocument();
    expect(screen.getByText(expectedContent)).toBeInTheDocument();
  });
});
