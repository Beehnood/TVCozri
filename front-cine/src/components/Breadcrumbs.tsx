import { Link } from "react-router-dom";
import { usePage } from "../seo";

export default function Breadcrumbs() {
  const page = usePage();
  if (!page?.crumbs.length) return null;
  return <nav aria-label="Fil d’Ariane" className="bg-black/80 px-5 py-3 text-sm text-white">
    {page.crumbs.map(({name,path}, i) =>
      <span key={path}>{i > 0 && <span aria-hidden="true"> / </span>}
        <Link aria-current={page.path === path ? "page" : undefined} to={path}>{name}</Link>
      </span>)}
  </nav>;
}
