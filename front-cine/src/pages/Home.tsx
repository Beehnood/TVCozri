import { detailPath } from "../seo";
import { useDraw } from "../service/useDraw";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  Film,
  Shuffle,
  UserRound,
  X,
} from "lucide-react";
import { Footer } from "../components/Footer";
import Login from "../components/Login";
import { Register } from "../components/Register";
import { useAuth } from "../contexts/AuthContext";
import { BlogService } from "../service/BlogService";
import { API_ORIGIN, CATALOG_URL } from "../config";
import { ToastContainer } from "react-toastify";
import "./Home.css";

type Movie = {
  id: number;
  title?: string;
  name?: string;
  overview?: string;
  poster_path?: string;
  backdrop_path?: string;
  release_date?: string;
  vote_average?: number;
  genre_ids?: number[];
};
const genres: Record<number, string> = {
  28: "Action",
  12: "Aventure",
  16: "Animation",
  35: "Comédie",
  80: "Crime",
  99: "Documentaire",
  18: "Drame",
  10751: "Famille",
  14: "Fantastique",
  36: "Histoire",
  27: "Horreur",
  10402: "Musique",
  9648: "Mystère",
  10749: "Romance",
  878: "Science-fiction",
  53: "Thriller",
  10752: "Guerre",
  37: "Western",
};
const moods: Record<string, number> = {
  Frissonner: 27,
  Rire: 35,
  "En amoureux": 10749,
  "En famille": 10751,
  Réfléchir: 99,
};
const image = "https://image.tmdb.org/t/p/";
const emptyMovies: Movie[] = [];
function useCatalog(path: string): {
  items: Movie[];
  path: string;
  loading?: boolean;
  error?: boolean;
} {
  const [state, set] = useState<{
    path: string;
    items: Movie[];
    error?: boolean;
  }>({ path: "", items: [] });
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    const [route, query] = path.split("?");
    const params = new URLSearchParams(query);
    params.set("language", "fr-FR");
    const timer = setTimeout(
      async () => {
        try {
          const response = await fetch(
            CATALOG_URL + "/" + route + "?" + params,
            { signal: controller.signal },
          );
          const data = await response.json();
          if (!response.ok || !Array.isArray(data.results)) throw Error();
          if (!controller.signal.aborted) set({ path, items: data.results });
        } catch {
          if (!controller.signal.aborted) set({ path, items: [], error: true });
        }
      },
      route.startsWith("search") ? 300 : 0,
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [path]);
  return state.path === path
    ? state
    : { path, items: emptyMovies, loading: true };
}

function Shelf({
  title,
  items,
  error,
  loading,
  series = false,
}: {
  title: string;
  items: Movie[];
  error?: boolean;
  loading?: boolean;
  series?: boolean;
}) {
  const row = useRef<HTMLDivElement>(null);
  function scroll(direction: number) {
    const el = row.current;
    if (el)
      el.scrollBy({ left: el.clientWidth * direction, behavior: "smooth" });
  }
  return (
    <section className="shelf">
      <h2>{title}</h2>
      {!items.length ? (
        <p role="status">
          {loading
            ? "Chargement…"
            : error
              ? "Catalogue indisponible pour le moment."
              : "Aucun résultat"}
        </p>
      ) : (
        <>
          <div ref={row} className="posters">
            {items.map((m) => {
              const content = (
                <>
                  {m.poster_path ? (
                    <img
                      loading="lazy"
                      src={image + "w342" + m.poster_path}
                      width={342} height={513}
                      alt={"Affiche de " + (m.title || m.name)}
                    />
                  ) : (
                    <Film />
                  )}
                  <span>{m.title || m.name}</span>
                </>
              );
              return (
                <Link key={m.id} to={detailPath(series ? "serie" : "film",m.id,m.title || m.name)}>
                  {content}
                </Link>
              );
            })}
          </div>
          {items.length > 2 &&
            [-1, 1].map((d) => (
              <button
                key={d}
                className={d === 1 ? "next" : "prev"}
                aria-label={d === 1 ? "Voir la suite" : "Revenir"}
                onClick={() => scroll(d)}
              >
                {d === 1 ? <ChevronRight /> : <ChevronLeft />}
              </button>
            ))}
        </>
      )}

    </section>
  );
}

type Preview = { movie: Movie; key: string };
type Video = { key: string; site: string; type: string; official: boolean };
async function preview(
  movie: Movie,
  signal: AbortSignal,
): Promise<Preview | null> {
  for (const language of ["fr-FR", "en-US"]) {
    const params = new URLSearchParams({
      language,
    });
    const response = await fetch(
      CATALOG_URL +
        "/movie/" +
        movie.id +
        "/videos?" +
        params,
      { signal },
    );
    if (!response.ok) return null;
    const data = await response.json();
    const videos: Video[] = Array.isArray(data.results) ? data.results : [];
    const trailers = videos.filter(
      (v) =>
        v.site === "YouTube" &&
        v.type === "Trailer" &&
        /^[a-zA-Z0-9_-]{11}$/.test(v.key),
    );
    const video = trailers.find((v) => v.official) || trailers[0];
    if (video) return { movie, key: video.key };
  }
  return null;
}

function Hero({
  movies,
  loading,
  error,
}: {
  movies: Movie[];
  loading?: boolean;
  error?: boolean;
}) {
  const [slides, setSlides] = useState<Preview[]>([]);
  const [index, setIndex] = useState(0);
  const [pending, setPending] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      setIndex(0);
      setSlides([]);
      setPending(true);
      const found: Preview[] = [];
      for (let i = 0; i < movies.length && found.length < 3; i += 3) {
        const batch = await Promise.all(
          movies
            .slice(i, i + 3)
            .map((movie) => preview(movie, signal).catch(() => null)),
        );
        if (signal.aborted) return;
        for (const entry of batch)
          if (entry && found.length < 3) found.push(entry);
        setSlides([...found]);
      }
      setPending(false);
    }
    load();
    return () => controller.abort();
  }, [movies]);
  const current = slides[index];
  return (
    <section
      className="feature"
      aria-label="Bandes-annonces des sorties récentes"
    >
      {current ? (
        <>
          <iframe
            loading="eager"
            key={current.key}
            title={"Bande-annonce de " + current.movie.title}
            src={
              "https://www.youtube-nocookie.com/embed/" +
              current.key +
              "?autoplay=1&mute=1&playsinline=1&rel=0"
            }
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
          />
          <div className="facts">
            <button
              disabled={slides.length < 2}
              aria-label="Film précédent"
              onClick={() =>
                setIndex((index + slides.length - 1) % slides.length)
              }
            >
              <ChevronLeft />
            </button>
            <h2 aria-live="polite">
              <small>
                Bande-annonce · {index + 1} / {slides.length}
              </small>
              <Link to={detailPath("film",current.movie.id,current.movie.title)}>
                {current.movie.title}
              </Link>
            </h2>
            <a
              href={"https://www.youtube.com/watch?v=" + current.key}
              target="_blank"
              rel="noreferrer"
            >
              YouTube ↗
            </a>
            <button
              disabled={slides.length < 2}
              aria-label="Film suivant"
              onClick={() => setIndex((index + 1) % slides.length)}
            >
              <ChevronRight />
            </button>
          </div>
        </>
      ) : (
        <p role="status">
          {loading || pending
            ? "Recherche des bandes-annonces…"
            : error
              ? "Catalogue indisponible pour le moment."
              : "Aucune bande-annonce disponible."}
        </p>
      )}
    </section>
  );
}

type Post = { id: number; title: string; image?: string };
function Journal() {
  const [posts, set] = useState<Post[]>([]);
  useEffect(() => {
    BlogService.getAll()
      .then((data) => {
        if (Array.isArray(data)) set(data.slice(0, 2));
      })
      .catch(() => set([]));
  }, []);
  const samples = [
    "Le renouveau des cinémas indépendants",
    "Les visages du cinéma de demain",
  ];
  return (
    <section className="journal">
      <h2>
        <Link to="/blogs">Le journal</Link>
      </h2>
      <div>
        {samples.map((title, i) => {
          const post = posts[i];
          return (
            <Link key={i} to={post ? detailPath("blog",post.id,post.title) : "/blogs"}>
              {post?.image ? (
                <img
                  alt={"Illustration de " + post.title} width={600} height={400}
                  loading="lazy"
                  src={API_ORIGIN + "/uploads/blogs/" + post.image}
                />
              ) : (
                <Film size={88} />
              )}
              {post ? "Le journal" : i ? "Découverte" : "Culture"}
              <strong>{post?.title || title}</strong>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

export function Home() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const [query, search] = useState(() => {
    const params = new URLSearchParams(location.search);
    return params.get("q") || params.get("query") || params.get("search") || params.get("recherche") || "";
  });
  useEffect(() => {
    if (!query.trim()) return;
    const tag = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (!tag) return;
    const previous = tag.content;
    tag.content = "noindex, nofollow";
    return () => { tag.content = previous; };
  }, [query]);
  const [filters, filter] = useState(["", "", ""]);
  const [mode, show] = useState("");
  const now = useCatalog("movie/now_playing?region=FR");
  const popular = useCatalog("movie/popular");
  const ids = filters.filter(Boolean);
  const path = query.trim()
    ? "search/movie?query=" + encodeURIComponent(query.trim())
    : ids.length
      ? "discover/movie?with_genres=" + ids.join(",")
      : mode;
  const result = useCatalog(path);
  const items = result.items.filter(
    (m) =>
      !query.trim() || ids.every((id) => m.genre_ids?.includes(Number(id))),
  );
  function reset(next = "") {
    show(next);
    search("");
    filter(["", "", ""]);
  }
  function reveal() {
    document
      .getElementById("discovery")
      ?.scrollIntoView?.({ behavior: "smooth" });
  }
  const top = "movie/top_rated";
  const filtered = path && mode !== "tv/popular";
  const candidates = filtered
    ? mode === top
      ? items.slice(0, 10)
      : items
    : popular.items;
  const drawingSource = filtered ? result : popular;
  return (
    <div className="cinema">
      <ToastContainer />
      <header>
        <Link to="/">
          <img
            src={
              import.meta.env.BASE_URL + "Refined TVCozri Logo on Black-1.png"
            }
            alt="TVCozri" width={1671} height={941} loading="eager"
          />
        </Link>
        <nav>
          <Link to="/" onClick={() => reset()}>
            Accueil
          </Link>
          <Link to="/collection">Collection</Link>
          <Link to="/films">Films</Link>
          <Link to="/series">Séries</Link>
        </nav>
        <div>
          {token ? (
            <>
              <Link aria-label="Profil" to="/user-profile">
                <UserRound />
              </Link>
              <button onClick={logout}>Se déconnecter</button>
            </>
          ) : (
            <>
              <Register />
              <Login />
            </>
          )}
        </div>
      </header>
      <main>
        <h1 className="sr-only">TVCozri – Films, séries et communauté cinéphile</h1>
        <Hero movies={now.items} loading={now.loading} error={now.error} />
        <div id="discovery">
          <input
            type="search"
            placeholder="Chercher"
            aria-label="Chercher un film"
            value={query}
            onChange={(e) => {
              search(e.target.value);
              show("");
            }}
          />
          <div className="categories">
            Les catégories souhaitées
            {filters.map((value, i) => (
              <select
                key={i}
                aria-label={"Catégorie " + (i + 1)}
                value={value}
                onChange={(e) => {
                  show("");
                  filter(filters.map((v, j) => (j === i ? e.target.value : v)));
                }}
              >
                <option value="">Toutes</option>
                {Object.entries(genres).map(([id, name]) => (
                  <option
                    disabled={ids.includes(id) && id !== value}
                    key={id}
                    value={id}
                  >
                    {name}
                  </option>
                ))}
              </select>
            ))}
            {path && (
              <button aria-label="Effacer les filtres" onClick={() => reset()}>
                <X />
              </button>
            )}
          </div>
          {path && (
            <Shelf
              {...result}
              items={mode === top ? items.slice(0, 10) : items}
              series={mode === "tv/popular"}
              title={
                mode === top
                  ? "Top 10 des films les mieux notés"
                  : mode
                    ? "Séries populaires"
                    : "Résultats"
              }
            />
          )}
        </div>
        <div className="picks">
          <Randomizing key={token || "guest"} connected={!!token} candidates={candidates}
            loading={!!drawingSource.loading} failed={!!drawingSource.error} />
          <button
            onClick={() => {
              reset(top);
              reveal();
            }}
          >
            <b>TOP 10</b>
            <strong>Les incontournables.</strong>Les films les mieux notés.
            <br />
            Découvrir
          </button>
        </div>
        <Shelf {...now} title="Sorties du moment" />
        <Shelf {...popular} title="Films les plus populaires" />
        <section className="moods">
          <h2>Votre envie du moment</h2>
          {Object.entries(moods).map(([label, id]) => (
            <button
              key={id}
              onClick={() => {
                reset();
                filter([String(id), "", ""]);
                reveal();
              }}
            >
              {label}
            </button>
          ))}
        </section>
        <Journal />
        <section className="join">
          <h2>Au-delà de l’écran</h2>Le cinéma vous rassemble.
          <Link to={token ? "/collection" : "/register"}>
            {token ? "Ma collection" : "Rejoindre TVCozri"}
          </Link>
        </section>
        {!token && (
          <form
            className="signup"
            onSubmit={(e) => {
              e.preventDefault();
              navigate("/register", {
                state: { email: new FormData(e.currentTarget).get("email") },
              });
            }}
          >
            <input
              required
              type="email"
              name="email"
              aria-label="E-mail"
              placeholder="E-mail"
            />
            <button>S’inscrire</button>
          </form>
        )}
      </main>
      <Footer />
    </div>
  );
}

function Randomizing({ connected, candidates, loading, failed }: {
  connected: boolean; candidates: Movie[]; loading: boolean; failed: boolean;
}) {
  const { movie, draw, disabled, status } = useDraw();
  function suggest() {
    const pool = candidates.filter(m => m.id !== movie?.id);
    const ids = (pool.length ? pool : candidates).map(m => m.id);
    if (connected && ids.length) draw({ candidates: ids.join(",") });
  }
  return (
    <section className="randomizer" aria-label="Randomizing">
      <div>
        <h2>Randomizing</h2>
        {connected && (
          <button onClick={suggest} disabled={disabled || !candidates.length}>
            <Shuffle size={18} />
            {movie ? "Relancer" : "Tirer au sort"}
          </button>
        )}
      </div>
      <div className="draw" aria-live="polite">
        {!connected ? (
          <Link to="/login">Se connecter pour tirer un film</Link>
        ) : movie ? (
          <Link to={detailPath("film",movie.id,movie.title)}>
            {movie.poster_path && <img width={200} height={300} alt={"Affiche de " + movie.title} src={movie.poster_path} />}
            <span>{movie.title}</span>
          </Link>
        ) : candidates.length ? (
          <button onClick={suggest} disabled={disabled} aria-label="Tirer un film au hasard">
            <span>?</span>
          </button>
        ) : (
          <p>{loading ? "Recherche de films…" : failed ? "Catalogue indisponible." : "Aucun film pour ces critères."}</p>
        )}
      </div>
      {status && <p role="status">{status}</p>}
    </section>
  );
}
