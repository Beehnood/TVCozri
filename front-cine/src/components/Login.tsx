import { AuthDialog } from "./AuthDialog";
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import "../App.css";
import { useAuth } from "../contexts/AuthContext";
import { API_BASE_URL } from "../config";

type LoginProps = {
  isPage?: boolean;
};

const Login = ({ isPage = false }: LoginProps) => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState<boolean>(isPage);

  const handleOpen = () => setIsOpen(true);
  const handleClose = () => {
    if (isPage) {
      navigate("/");
      return;
    }

    setIsOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (!email.trim()) {
      setError("Veuillez saisir votre adresse e-mail.");
      return;
    }

    if (!password) {
      setError("Veuillez saisir votre mot de passe.");
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error("Adresse e-mail ou mot de passe incorrect.");
        }

        if (response.status === 429) {
          throw new Error("Trop de tentatives. Réessayez dans quelques minutes.");
        }

        throw new Error(
          data.error || data.message || "Connexion impossible pour le moment.",
        );
      }

      if (!data.token) {
        throw new Error("Connexion impossible : aucun token reçu du serveur.");
      }

      login(data.token);
      localStorage.setItem("token", data.token);

      navigate("/"); // Redirection après connexion
    } catch (err) {
      if (err instanceof TypeError) {
        setError(
          "Impossible de joindre le serveur de connexion. En local, lancez le backend Symfony sur http://localhost:8000. Sur GitHub Pages, configurez VITE_API_BASE_URL avec l’URL de votre API en ligne.",
        );
        return;
      }

      setError(
        (err instanceof Error && err.message) ||
          "Impossible de se connecter. Vérifiez votre connexion puis réessayez.",
      );
    }
  };

  return (
    <>
      {!isPage && (
        <button
          onClick={handleOpen}
          className="auth-trigger"
        >
          Connexion
        </button>
      )}

      {isOpen && (
        <AuthDialog title="Connexion" onClose={handleClose}>
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Email */}
              <div>
                <label htmlFor="email">
                  Email
                </label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Entrez votre email"
                  required
                />
              </div>

              {/* Mot de passe */}
              <div>
                <label htmlFor="password">
                  Mot de passe
                </label>
                <input
                  type="password"
                  id="password"
                  name="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Entrez votre mot de passe"
                  required
                />
              </div>

              {/* Message d'erreur */}
              {error && <p role="alert">{error}</p>}

              <button
                type="submit"
              >
                Se connecter
              </button>
            </form>

            <p className="auth-note">
              Pas encore de compte ?{" "}
              <Link to="/register">
                S'inscrire
              </Link>
            </p>
        </AuthDialog>
      )}
    </>
  );
};

export default Login;
