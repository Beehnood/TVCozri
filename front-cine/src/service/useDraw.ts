import { useState } from "react";
import axios from "axios";
import { api } from "./Http-service";

type Suggestion = {
  id: number;
  title: string;
  poster_path: string | null;
  tries_left: number;
};

export function useDraw() {
  const [movie, setMovie] = useState<Suggestion>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [remaining, setRemaining] = useState<number>();

  async function draw(params: { providers?: string; candidates?: string }) {
    if (loading || remaining === 0) return;
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get<Suggestion>("/randomize", { params });
      setMovie(data);
      setRemaining(data.tries_left);
    } catch (e) {
      const response = axios.isAxiosError(e) ? e.response : undefined;
      if (response?.data?.tries_left === 0) setRemaining(0);
      setError(response?.status === 401 ? "Reconnectez-vous pour tirer un film." :
        response?.data?.error || "Erreur pendant le tirage.");
    } finally {
      setLoading(false);
    }
  }

  const status = error || (loading ? "Tirage en cours…" :
    remaining === 0 ? "Quota atteint. Revenez demain." :
    remaining ? `${remaining} tirage${remaining > 1 ? "s" : ""} restant${remaining > 1 ? "s" : ""} aujourd’hui` : "");
  return { movie, draw, status, loading, disabled: loading || remaining === 0 };
}
