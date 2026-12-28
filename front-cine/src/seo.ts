import { createContext, useContext, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { API_BASE_URL } from "./config";

export function detailPath(type: "film" | "serie" | "blog" | "liste", id: number, title = "") {
  const slug = title.toLowerCase().replaceAll("œ","oe").replaceAll("æ","ae").replaceAll("ß","ss")
    .normalize("NFD").replace(/\p{Mn}/gu,"").replace(/[^a-z0-9]+/g,"-")
    .slice(0,90).replace(/^-|-$/g,"");
  return `/${type}/${id}-${slug || type}`;
}

export type Page = {
  status: number; path: string; url: string; name: string; title: string; description: string;
  type: string; image: string; index: boolean; schema: object[];
  crumbs: {name: string; path: string}[];
  cards?: {path:string; poster?:string|null; name:string}[];
  article?: {id: number; title: string; image?: string; video?: string; content: string; user: {id?:number}};
  media?: {
    title: string; overview: string; release_date: string; genres: string[];
    runtime?: number; seasons?: number; backdrop_path?: string; hero: string; directors: string[];
    rating?: {ratingValue:number; ratingCount:number};
    cast: {id:number; profile_path?:string; name:string; character:string}[];
    providers: {provider_id:number; provider_name:string; logo_path:string}[];
  };
};

export const PageContext = createContext<Page | null>(null);
export const usePage = () => useContext(PageContext);

function syncHead(page: Page | null) {
  document.head.querySelectorAll("[data-seo]").forEach(node => node.remove());
  function add(tag: string, attrs: Record<string,string>, text = "") {
    const element = document.createElement(tag);
    element.dataset.seo = "";
    for (const [k,v] of Object.entries(attrs)) element.setAttribute(k,v);
    element.textContent = text;
    document.head.append(element);
  }
  add("title", {}, page?.title || "TVCozri");
  add("meta", { name:"robots", content:page?.index ? "index, follow" : "noindex, nofollow" });
  if (!page) return;
  if (page.index) add("link", { rel:"canonical", href:page.url });
  const tags = {
    description:page.description, "og:type":page.type, "og:locale":"fr_FR", "og:site_name":"TVCozri",
    "og:title":page.title, "og:description":page.description, "og:url":page.url,
    "og:image":page.image, "og:image:alt":page.name, "twitter:card":"summary_large_image",
    "twitter:title":page.title, "twitter:description":page.description, "twitter:image":page.image,
  };
  Object.entries(tags).forEach(([key,content]) =>
    add("meta", {[key.startsWith("og:") ? "property":"name"]:key,content}));
  page.schema.forEach(schema => add("script", {type:"application/ld+json"},
    JSON.stringify(schema).replaceAll("<","\\u003c")));
}

const initial = location.hash.startsWith("#/") ? null : document.getElementById("initial-page");
const bootstrap: Page | null = initial?.textContent ? JSON.parse(initial.textContent) : null;
initial?.remove();

export function useRoutePage() {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const route = pathname + search;
  const [result, setResult] = useState<{route: string; page: Page} | null>(
    () => bootstrap && (bootstrap.status !== 200 || bootstrap.path === pathname) ? {route, page:bootstrap} : null
  );
  const page = result?.route === route ? result.page : null;
  useEffect(() => {
    syncHead(page);
    if (page) return;
    const controller = new AbortController();
    const query = new URLSearchParams(search);
    const params = new URLSearchParams({path:pathname});
    if (["q","search","query","recherche"].some(k => query.has(k))) params.set("search","1");
    fetch(API_BASE_URL + "/seo?" + params, {signal: controller.signal})
      .then(res => res.json())
      .then((data: Page) => {
        if (controller.signal.aborted) return;
        if (!Array.isArray(data.schema) || !Array.isArray(data.crumbs)) throw new Error("Missing page data");
        if (data.status === 200 && data.path !== pathname) {
          navigate(data.path + search, {replace:true});
        } else {
          setResult({route,page:data});
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({route,page:{
          status:503, path:pathname, name:"Page temporairement indisponible", title:"Page indisponible | TVCozri",
          url:location.origin + pathname, index:false, description:"Veuillez réessayer.", type:"website",
          image:new URL("/Refined TVCozri Logo on Black-1.png",location.origin).href, schema:[], crumbs:[],
        }});
      });
    return () => controller.abort();
  },[route, pathname, search, page, navigate]);
  return page;
}
