import { Link, Routes, Route } from "react-router-dom";
import "./index.css";
import { PageContext, useRoutePage } from "./seo";
import { CatalogGrid } from "./pages/CatalogGrid";
import Breadcrumbs from "./components/Breadcrumbs";

import { AuthProvider } from "./contexts/AuthContext";
import { ExitProvider } from "./contexts/ExitContext";

import PrivateRoute from "./components/PrivateRoute";
import Logout from "./components/Logout";
import Randomizer from "./components/Randomaizer";
import ContactPage from "./components/ContactModal";

import { Home } from "./pages/Home";
import { Collection } from "./pages/Collection";
import { UserProfile } from "./pages/UserProfile";

import { Film_page } from "./pages/Films-Pages/Films_page";
import { FilmProduit_page } from "./pages/Films-Pages/FilmProduit_page";

import { BlogsList_page } from "./pages/Blogs-Pages/Blogs";
import { CreateBlog_page } from "./pages/Blogs-Pages/CreateBlog_page";

import { Register_page } from "./pages/Register_page";
import { Login_page } from "./pages/Login_page";

import BlogPage from "./components/Blogs/BlogPage";
import EditBlogPage from "./components/Blogs/EditBlogPage";

function App() {
  const page = useRoutePage();
  return (
    <AuthProvider>
      <PageContext.Provider value={page}>
      <div className="app-background flex min-h-screen flex-col text-black">
        {page && page.status !== 200 ? (
          <main className="p-12 text-center text-white">
            <h1 className="text-3xl">{page.name}</h1>
            <p>{page.description}</p><Link to="/">Retour à l’accueil</Link>
          </main>
        ) : <>
        <Routes>
          {/* Pages publiques */}
          <Route path="/" element={<Home />} />
          <Route path="/register" element={<><h1 className="sr-only">Inscription à TVCozri</h1><Register_page /></>} />
          <Route path="/login" element={<><h1 className="sr-only">Connexion à TVCozri</h1><Login_page /></>} />
          <Route path="/logout" element={<><h1 className="sr-only">Déconnexion</h1><Logout /></>} />
          <Route path="/contact" element={<><Breadcrumbs /><h1 className="sr-only">Contacter TVCozri</h1><ContactPage standalone /></>} />

          {/* Blogs */}
          <Route path="/blogs" element={<BlogsList_page />} />
          <Route path="/blog/:slug" element={<><Breadcrumbs /><BlogPage /></>} />
          <Route path="/edit-blog/:id" element={<PrivateRoute><EditBlogPage /></PrivateRoute>} />

          <Route
            path="/create-blog"
            element={
              <PrivateRoute>
                <CreateBlog_page />
              </PrivateRoute>
            }
          />

          {/* Films */}
          <Route path="/films" element={<Film_page />} />
          <Route path="/film/:slug" element={<FilmProduit_page />} />
          <Route path="/serie/:slug" element={<FilmProduit_page />} />
          <Route path="/liste/:slug" element={<CatalogGrid />} />
          <Route path="/series" element={<CatalogGrid />} />

          {/* Collection */}
          <Route path="/collection" element={<Collection />} />

          {/* Profil */}
          <Route
            path="/user-profile"
            element={
              <PrivateRoute>
                <ExitProvider>
                  <UserProfile />
                </ExitProvider>
              </PrivateRoute>
            }
          />

          {/* Randomizer */}
          <Route
            path="/randomizer"
            element={
              <PrivateRoute>
                <><h1 className="sr-only">Tirage de film</h1><Randomizer /></>
              </PrivateRoute>
            }
          />

          {/* 404 */}
          <Route
            path="*"
            element={
              <div className="mt-20 text-center text-yellow-400">
                <h1>Page introuvable</h1>
              </div>
            }
          />
        </Routes></>}
      </div>
    </PageContext.Provider>
    </AuthProvider>
  );
}

export default App;
