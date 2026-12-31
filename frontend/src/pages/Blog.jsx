import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import Loading from "../components/Loading";

export default function Blog() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/blog/posts/").then(({ data }) => {
      setPosts(data.results || data);
      setLoading(false);
    });
  }, []);

  return (
    <div className="max-w-5xl mx-auto px-6 py-12">
      <header className="text-center mb-12">
        <h1 className="font-serif text-5xl text-sage-800">The Journal</h1>
        <p className="text-sage-600 mt-2">
          Notes on herbs, seasons, and simple rituals for everyday wellness
        </p>
      </header>

      {loading ? (
        <Loading />
      ) : posts.length === 0 ? (
        <p className="text-center text-sage-500 italic py-16">
          No posts yet — check back soon.
        </p>
      ) : (
        <div className="grid md:grid-cols-2 gap-8">
          {posts.map((post) => (
            <Link to={`/blog/${post.slug}`} key={post.id} className="card">
              {post.featured_image && (
                <div className="aspect-[4/3] bg-sage-50 overflow-hidden">
                  <img
                    src={post.featured_image}
                    alt={post.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <div className="p-6">
                <p className="uppercase tracking-wider text-xs text-amber-dark mb-2">
                  {post.category_display}
                </p>
                <h2 className="font-serif text-2xl text-sage-800 mb-2">
                  {post.title}
                </h2>
                <p className="text-sage-500 text-sm">
                  {post.published_date} · by {post.author}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
