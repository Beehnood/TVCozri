import { AuthDialog } from "./AuthDialog";
import { api } from "../service/Http-service";
import { API_BASE_URL } from "../config";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

type RegisterProps = {
  isPage?: boolean;
  initialEmail?: string;
};

type RegisterForm = {
  email: string;
  password: string;
  username: string;
  interests: string[];
};

const passwordRules = [
  "8 caractères minimum",
  "1 lettre majuscule",
  "1 lettre minuscule",
  "1 chiffre",
];

const getPasswordError = (password: string) => {
  if (password.length < 8) {
    return "Le mot de passe doit contenir au moins 8 caractères.";
  }

  if (!/[A-Z]/.test(password)) {
    return "Le mot de passe doit contenir au moins une lettre majuscule.";
  }

  if (!/[a-z]/.test(password)) {
    return "Le mot de passe doit contenir au moins une lettre minuscule.";
  }

  if (!/\d/.test(password)) {
    return "Le mot de passe doit contenir au moins un chiffre.";
  }

  return null;
};

const textFields: Array<{
  label: string;
  name: "username" | "email" | "password";
}> = [
  { label: "Nom d'utilisateur", name: "username" },
  { label: "Email", name: "email" },
  { label: "Mot de passe", name: "password" },
];

  const fallbackGenres = [
    { id: 28, name: "Action" },
    { id: 35, name: "Comédie" },
    { id: 18, name: "Drame" },
    { id: 27, name: "Horreur" },
    { id: 878, name: "Science-Fiction" },
    { id: 10749, name: "Romance" },
    { id: 16, name: "Animation" },
    { id: 99, name: "Documentaire" },
  ];

export const Register = ({ isPage = false, initialEmail = "" }: RegisterProps) => {
  const navigate = useNavigate();

  const [form, setForm] = useState<RegisterForm>({
    email: initialEmail,
    password: "",
    username: "",
    interests: ["", "", ""],
  });


  const [error, setError] = useState<string | null>(null);
  const [genres, setGenres] = useState<{ id: number; name: string }[]>([]);
  const [isOpen, setIsOpen] = useState<boolean>(isPage);

  const handleOpen = () => setIsOpen(true);
  const handleClose = () => {
    if (isPage) {
      navigate("/login");
      return;
    }

    setIsOpen(false);
  };

  // Charger la liste des genres depuis le backend
  useEffect(() => {
    const fetchGenres = async () => {
      try {
        const response = await api.get("/movies/genres");
        const data = await response.data;
        setGenres(data);
      } catch (err) {
        console.error("❌ Erreur:", err);
        setGenres(fallbackGenres);
      }
    };

    fetchGenres();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleGenreChange = (index: number, value: string) => {
    const updated = [...form.interests];
    updated[index] = value;
    setForm({ ...form, interests: updated });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const passwordError = getPasswordError(form.password);
    if (passwordError) {
      setError(passwordError);
      return;
    }

    const selectedInterests = form.interests.filter(Boolean);
    if (selectedInterests.length !== 3) {
      setError("Veuillez choisir 3 genres préférés.");
      return;
    }

    if (new Set(selectedInterests).size !== 3) {
      setError("Veuillez choisir 3 genres différents.");
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(form),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          data.error || data.message || "Erreur lors de l'inscription",
        );
      }

      navigate("/login");
    } catch (err) {
      if (err instanceof TypeError) {
        setError(
          "Impossible de joindre le serveur d’inscription. En local, lancez le backend Symfony sur http://localhost:8000. Sur GitHub Pages, configurez VITE_API_BASE_URL avec l’URL de votre API en ligne.",
        );
        return;
      }

      setError(
        (err instanceof Error && err.message) ||
          "Impossible de créer le compte pour le moment. Vérifiez votre connexion puis réessayez.",
      );
    }
  };

  const registerModal = isOpen ? (
      <AuthDialog title="Inscription" onClose={handleClose}>
        <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
            {/* Inputs texte */}
            {textFields.map(({ label, name }) => (
              <div key={name} className={name === "password" ? "sm:col-span-2" : ""}>
                <label
                  htmlFor={name}
                >
                  {label}
                </label>
                <input
                  type={
                    name === "password"
                      ? "password"
                      : name === "email"
                        ? "email"
                        : "text"
                  }
                  id={name}
                  name={name}
                  value={form[name]}
                  onChange={handleChange}
                  required
                  placeholder={`Entrez votre ${label.toLowerCase()}`}
                />
                {name === "password" && (
                  <p className="mt-1 text-xs leading-5 text-[#cccbe3]">
                    Mot de passe requis : {passwordRules.join(", ")}.
                  </p>
                )}
              </div>
            ))}
          </div>

          {/* Sélecteurs de genres */}
          <fieldset>
            <legend>Choisissez 3 genres préférés</legend>
            <div className="grid gap-2 sm:grid-cols-3 sm:gap-3">
              {[0, 1, 2].map((i) => (
                <select
                  key={i}
                  aria-label={`Genre préféré ${i + 1}`}
                  value={form.interests[i]}
                  onChange={(e) => handleGenreChange(i, e.target.value)}
                  required
                >
                  <option value="">Genre {i + 1}</option>
                  {genres.map((g) => (
                    <option
                      key={g.id}
                      value={g.name}
                      disabled={
                        form.interests.includes(String(g.name)) &&
                        form.interests[i] !== String(g.name)
                      }
                    >
                      {g.name}
                    </option>
                  ))}
                </select>
              ))}
            </div>
          </fieldset>

          <button type="submit">S'inscrire</button>


          {error && <p role="alert">{error}</p>}
        </form>
      </AuthDialog>
  ) : null;

  return (
    <>
      {/* Bouton d'ouverture */}
      {!isPage && (
        <button
          onClick={handleOpen}
          className="auth-trigger"
        >
          Inscription
        </button>
      )}

      {/* Le portail évite qu'un parent responsive `hidden` masque la modale. */}
      {registerModal}
    </>
  );
};
