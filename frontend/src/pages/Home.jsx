import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";

function Section({ title, subtitle, children, actionHref, actionLabel }) {
  return (
    <section className="max-w-6xl mx-auto px-6 py-16">
      <div className="flex items-end justify-between mb-8">
        <div>
          <h2 className="font-serif text-3xl md:text-4xl text-sage-800">{title}</h2>
          {subtitle && <p className="text-sage-600 mt-1">{subtitle}</p>}
        </div>
        {actionHref && (
          <Link to={actionHref} className="text-sage-600 hover:text-sage-800 text-sm">
            {actionLabel} →
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

export default function Home() {
  const [products, setProducts] = useState([]);
  const [posts, setPosts] = useState([]);

  useEffect(() => {
    api.get("/store/products/").then(({ data }) => {
      setProducts((data.results || data).slice(0, 4));
    });
    api.get("/blog/posts/").then(({ data }) => {
      setPosts((data.results || data).slice(0, 3));
    });
  }, []);

  return (
    <div>
      {/* Hero */}
      <section className="relative bg-gradient-to-br from-cream via-sage-50 to-cream">
        <div className="max-w-6xl mx-auto px-6 py-24 md:py-32 text-center">
          <p className="uppercase tracking-[0.3em] text-xs text-sage-600 mb-4">
            Hand-crafted herbal apothecary
          </p>
          <h1 className="font-serif text-5xl md:text-7xl text-sage-800 leading-tight mb-6">
            Rooted in the old ways.<br />
            <span className="italic text-amber-dark">Tended by hand.</span>
          </h1>
          <p className="text-sage-700 text-lg max-w-2xl mx-auto mb-10 leading-relaxed">
            Small-batch tinctures, dried herbs, and teas, made with care for everyday wellness
            and seasonal rituals.
          </p>
          <div className="flex gap-4 justify-center flex-wrap">
            <Link to="/shop" className="btn-primary">Shop remedies</Link>
            <Link to="/consultations" className="btn-outline">Book a consultation</Link>
          </div>
        </div>
      </section>

      {/* Featured products */}
      <Section
        title="Featured remedies"
        subtitle="A few favourites from the shelf"
        actionHref="/shop"
        actionLabel="View all"
      >
        {products.length === 0 ? (
          <p className="text-sage-500 italic text-center">
            Products will appear here once added through the admin.
          </p>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {products.map((p) => (
              <Link to={`/shop/${p.slug}`} key={p.id} className="card">
                <div className="aspect-square bg-sage-50 overflow-hidden">
                  {p.primary_image ? (
                    <img
                      src={p.primary_image}
                      alt={p.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-sage-300">
                      <span className="font-serif italic">no image</span>
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <h3 className="font-serif text-lg text-sage-800">{p.name}</h3>
                  <p className="text-amber-dark font-medium mt-1">${Number(p.price).toFixed(2)}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </Section>

      {/* Values strip */}
      <section className="bg-sage-50 py-16">
        <div className="max-w-6xl mx-auto px-6 grid md:grid-cols-3 gap-10">
          {[
            { title: "Small batch", text: "Every tincture and blend is made in small quantities, by hand." },
            { title: "Traditional methods", text: "Sourcing and preparation grounded in folk-herbalism practice." },
            { title: "Personalised care", text: "Book a consultation to find a remedy tailored to you." },
          ].map((v) => (
            <div key={v.title}>
              <h3 className="font-serif text-xl text-sage-800 mb-2">{v.title}</h3>
              <p className="text-sage-700 text-sm leading-relaxed">{v.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Blog */}
      <Section
        title="From the journal"
        subtitle="Notes on herbs, seasons, and wellness"
        actionHref="/blog"
        actionLabel="Read all posts"
      >
        {posts.length === 0 ? (
          <p className="text-sage-500 italic text-center">
            Blog posts will appear here once published.
          </p>
        ) : (
          <div className="grid md:grid-cols-3 gap-6">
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
                <div className="p-5">
                  <p className="uppercase tracking-wider text-xs text-amber-dark mb-2">
                    {post.category_display}
                  </p>
                  <h3 className="font-serif text-xl text-sage-800">{post.title}</h3>
                </div>
              </Link>
            ))}
          </div>
        )}
      </Section>
    </div>
  );
}
