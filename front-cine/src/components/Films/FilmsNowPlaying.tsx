import { CATALOG_URL } from "../../config";
import { useEffect, useState } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation } from "swiper/modules";
import "swiper/css";
import { Link } from "react-router-dom";
import { detailPath } from "../../seo";

interface Filme {
  id: number;
  title: string;
  poster_path: string | null;
  release_date: string;
}


export const FilmsNowPlaying = () => {
  const [filmes, setFilmes] = useState<Filme[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchFilmes = async () => {
      try {
        const response = await fetch(
          `${CATALOG_URL}/movie/now_playing?language=fr-FR`
        );
        const data = await response.json();

        if (data.results && Array.isArray(data.results)) {
          setFilmes(data.results);
        } else {
          throw new Error("Données invalides");
        }
      } catch (error) {
        setError(error instanceof Error ? error.message : "Erreur inattendue");
      } finally {
        setLoading(false);
      }
    };

    fetchFilmes();
  }, []);

  if (loading)
    return (
      <div className="h-96 bg-black/35 flex items-center justify-center">
        <p className="text-yellow-400 text-xl">Chargement...</p>
      </div>
    );

  if (error)
    return (
      <div className="h-96 bg-black/35 flex items-center justify-center">
        <p className="text-red-500 text-xl">{error}</p>
      </div>
    );

  return (
    <section className="bg-black/35 py-10">
      {/* LES FILMS SORTIES DU MOMENTS */}
      <div className="w-full max-w-7xl mx-auto px-6">
        <h2 className="text-xl sm:text-2xl font-bold mb-4 text-white">
          Sorties du moment
        </h2>
        <Swiper
          slidesPerView={2}
          spaceBetween={12}
          breakpoints={{
            640: { slidesPerView: 3 },
            768: { slidesPerView: 4 },
            1024: { slidesPerView: 6 },
            1280: { slidesPerView: 9 },
          }}
          navigation
          pagination={{ clickable: true }}
          scrollbar={{ draggable: true }}
          modules={[Navigation]}
          className="w-full"
        >
          {filmes.length > 0 ? (
            filmes.map((filme, index) => (
              <SwiperSlide key={filme.id}>
                <Link className="block" to={detailPath("film", filme.id, filme.title)}>
                <div className="rounded-lg overflow-hidden shadow-lg hover:scale-105 transition-transform duration-300">
                  <img width={500} height={750} loading={index === 0 ? "eager" : "lazy"} fetchPriority={index === 0 ? "high" : "auto"}
                    src={
                      filme.poster_path
                        ? `https://image.tmdb.org/t/p/w500${filme.poster_path}`
                        : "/Refined%20TVCozri%20Logo%20on%20Black-1.png"
                    }
                    alt={"Affiche du film " + filme.title}
                    className="w-full h-[240px] object-cover"
                  />
                </div>
                <p className="mt-2 text-base sm:text-xl md:text-2xl text-center text-white line-clamp-1">
                  {filme.title}
                </p>
                <p className="text-sm sm:text-lg md:text-xl text-gray-400 text-center">
                  {new Date(filme.release_date).toLocaleDateString("fr-FR", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </p>
                </Link>
              </SwiperSlide>
            ))
          ) : (
            <SwiperSlide>
              <div className="w-full h-[240px] flex items-center justify-center bg-gray-800 text-yellow-400">
                Aucun film
              </div>
            </SwiperSlide>
          )}
        </Swiper>
      </div>
    </section>
  );
};
