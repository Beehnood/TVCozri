import { Link } from "react-router-dom";
import { usePage } from "../seo";
import { MainLayout } from "../layouts/MainLayout";

export function CatalogGrid() {
  const page = usePage();
  return <MainLayout>
    <section className="bg-black/35 p-6">
      <h1 className="mb-6 text-3xl font-bold">{page?.name || "Chargement…"}</h1>
      <div className="grid grid-cols-2 gap-5 sm:grid-cols-4 lg:grid-cols-6">
        {(page?.cards ?? []).map((item,i) => <Link key={item.path} to={item.path}>
          {item.poster && <img loading={i < 2 ? "eager" : "lazy"} fetchPriority={i === 0 ? "high" : "auto"} width={342} height={513}
            className="mb-2 w-full rounded-xl" src={"https://image.tmdb.org/t/p/w342"+item.poster}
            alt={"Affiche de "+item.name} />}
          {item.name}
        </Link>)}
      </div>
    </section>
  </MainLayout>;
}
