import { useState, useEffect } from "react";
import { api } from "../../service/Http-service";
import { useAuth } from "../../contexts/AuthContext";
import { usePage, type Page } from "../../seo";
import { Link, useNavigate, useParams } from "react-router-dom";
import Button from "../Buttons/Button";
import { BlogService } from "../../service/BlogService";
import { API_BASE_URL } from "../../config";

const API_ORIGIN = API_BASE_URL.replace(/\/api$/, "");

type TUser = {
  id: number;
  username: string;
};

function BlogPage() {
  const { user } = useAuth() as { user: TUser | null };
  const page = usePage();
  const { id } = useParams();
  const [article,setArticle] = useState<Page["article"] | null>();
  useEffect(() => {
    if (!id || page) return;
    let active = true;
    api.get("/blogs/"+id).then(res => { if (active) setArticle(res.data); })
      .catch(() => { if (active) setArticle(null); });
    return () => { active = false; };
  },[id,page]);
  const blog = page?.article ?? article;
  const navigate = useNavigate();
  if (blog === null) return <h1>Échec de la récupération du blog</h1>;
  if (!blog) return <h1 className="text-center text-white">Chargement de l’article…</h1>;

  const handleDelete = async () => {
    if (!window.confirm("Êtes-vous sûr de vouloir supprimer cet article ?"))
      return;
    try {
      await BlogService.deleteById(blog.id);
      alert("Article supprimé avec succès");
      navigate("/blogs");
    } catch (err) {
      console.error("Erreur lors de la suppression : ", err);
      alert("Échec de la suppression de l'article");
    }
  };

  return (
    <section className="bg-black/35 w-full min-h-screen p-4 sm:p-8">
      <div className="container bg-orange-100/95 p-4 sm:p-8 md:p-12 rounded-lg mx-auto">
        <h1 className="font-extrabold italic text-black text-3xl sm:text-5xl md:text-6xl mb-6 break-words">
          "{blog?.title}"
        </h1>
        

        {blog.image && (
          <div className="w-full text-black mb-6">
            <img width={1200} height={630} loading="eager" fetchPriority="high"
              src={`${API_ORIGIN}/uploads/blogs/${blog?.image}`}
              alt={"Illustration de l’article " + blog.title}
              className="w-full max-h-96 object-cover rounded-lg mb-4"
            />
          </div>
        )}
        {blog.video && (
          <div className="w-full text-black mb-6">
            {(() => {
              const videoUrl = `${API_ORIGIN}/uploads/blogs/videos/${blog.video}`;
              return (
                <>
            <video
              src={videoUrl}
              className="w-full max-h-96 rounded-lg bg-black"
              controls
            />
                  <a
                    href={videoUrl}
                    download
                    className="mt-2 inline-block text-blue-700 underline"
                  >
                    Télécharger la vidéo
                  </a>
                </>
              );
            })()}
          </div>
        )}
         <p className="font-light bg-amber-400 text-black mb-6 p-3">{blog?.content}</p>
         {user && blog.user?.id && user.id === blog.user.id && (
        
        <div className="flex flex-col gap-4 mt-6 sm:flex-row">
          <Link className="rounded-full bg-[#FFDE07] text-black py-1 px-6 m-1" to={`/edit-blog/${blog.id}`}>Modifier
          </Link>
          <Button onClick={handleDelete} variant="danger">
            Supprimer
          </Button>
        </div>
        
      )} 
           
      </div>
      {/* Boutons d’action → seulement pour l’auteur */}
     
       
      
    
     
    </section>
  );
}

export default BlogPage;
