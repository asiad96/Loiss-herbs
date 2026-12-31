import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../api";
import Loading from "../components/Loading";

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const activeCategory = params.get("category") || "";
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/store/categories/").then(({ data }) => setCategories(data));
  }, []);

  useEffect(() => {
    setLoading(true);
    const url = activeCategory
      ? `/store/products/?category=${activeCategory}`
      : "/store/products/";
    api.get(url).then(({ data }) => {
      setProducts(data.results || data);
      setLoading(false);
    });
  }, [activeCategory]);

  return (
    <div className="max-w-6xl mx-auto px-6 py-12">
      <header className="mb-10 text-center">
        <h1 className="font-serif text-5xl text-sage-800">The Shop</h1>
        <p className="text-sage-600 mt-2">Hand-crafted herbal remedies, teas, and tinctures</p>
      </header>

      <div className="flex flex-wrap gap-2 justify-center mb-10">
        <button
          onClick={() => setParams({})}
          className={`px-4 py-1.5 rounded-full text-sm transition-colors ${
            !activeCategory
              ? "bg-sage-600 text-cream"
              : "bg-sage-50 text-sage-700 hover:bg-sage-100"
          }`}
        >
          All
        </button>
        {categories.map((c) => (
          <button
            key={c.id}
            onClick={() => setParams({ category: c.slug })}
            className={`px-4 py-1.5 rounded-full text-sm transition-colors ${
              activeCategory === c.slug
                ? "bg-sage-600 text-cream"
                : "bg-sage-50 text-sage-700 hover:bg-sage-100"
            }`}
          >
            {c.name}
          </button>
        ))}
      </div>

      {loading ? (
        <Loading />
      ) : products.length === 0 ? (
        <p className="text-center text-sage-500 italic py-16">
          No products yet. Check back soon.
        </p>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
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
                <div className="flex items-center justify-between mt-1">
                  <span className="text-amber-dark font-medium">
                    ${Number(p.price).toFixed(2)}
                  </span>
                  {!p.is_in_stock && (
                    <span className="text-xs text-sage-500 italic">Sold out</span>
                  )}
                  {p.is_made_to_order && p.is_in_stock && (
                    <span className="text-xs text-sage-500 italic">Made to order</span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
