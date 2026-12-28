import { CATALOG_URL } from "../config";
import React, { useEffect, useState } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation } from "swiper/modules";
import "swiper/css";
import "swiper/css/navigation";
import { Link } from "react-router-dom";
import { detailPath } from "../seo";



interface Movie {
  id: number;
  title: string;
  poster_path: string | null;
}

interface Genre {
  id: number;
  name: string;
}


const Collection: React.FC = () => {
  const [filmsByGenre, setFilmsByGenre] = useState<Record<string, { id: number; films: Movie[] }>>({});

  useEffect(() => {
    const fetchGenresAndMovies = async () => {
      try {
        const genreRes = await fetch(
          `${CATALOG_URL}/genre/movie/list?language=fr-FR`
        );
        const genreData = await genreRes.json();
        const genres: Genre[] = genreData.genres;

        const genreMovies: Record<string, { id: number; films: Movie[] }> = {};

        for (const genre of genres) {
          const movieRes = await fetch(
            `${CATALOG_URL}/discover/movie?with_genres=${genre.id}&language=fr-FR`
          );
          const movieData = await movieRes.json();
          genreMovies[genre.name] = { id: genre.id, films: movieData.results.slice(0, 15) }; // Limit to 15 films per genre
        }

        setFilmsByGenre(genreMovies);
      } catch (error) {
        console.error("Erreur de récupération :", error);
      }
    };

    fetchGenresAndMovies();
  }, []);

  return (
    <section className="bg-black/35 text-white px-6 py-10 space-y-12">
      {Object.entries(filmsByGenre).map(([genre, { id, films }], row) => (
        <div className="w-full max-w-7xl mx-auto px-6" key={genre}>
          <h2 className="text-xl sm:text-2xl font-bold mb-4"><Link to={detailPath("liste", id, genre)}>{genre}</Link></h2>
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
            {films.map((film, index) => (
              <SwiperSlide key={film.id}>
                <Link className="block" to={detailPath("film", film.id, film.title)}>
                <div className="rounded-lg  overflow-hidden shadow-lg hover:scale-105 transition-transform duration-300">
                  <img width={500} height={750} loading={row === 0 && index === 0 ? "eager" : "lazy"}
                    src={
                      film.poster_path
                        ? `https://image.tmdb.org/t/p/w500${film.poster_path}`
                        : "/Refined%20TVCozri%20Logo%20on%20Black-1.png"
                    }
                    alt={"Affiche du film " + film.title}
                    className="w-full h-[220px] sm:h-[240px] object-cover"
                  />
                </div>
                <p className="mt-2 text-sm text-center line-clamp-1">
                  {film.title}
                </p>
                </Link>
              </SwiperSlide>
            ))}
          </Swiper>
        </div>
      ))}
    </section>
  );
};

export default Collection;
