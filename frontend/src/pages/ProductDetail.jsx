import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api";
import { useCart } from "../context/CartContext";
import Loading from "../components/Loading";

export default function ProductDetail() {
  const { slug } = useParams();
  const [product, setProduct] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const { addItem } = useCart();

  useEffect(() => {
    api.get(`/store/products/${slug}/`).then(({ data }) => {
      setProduct(data);
      const img = data.images?.find((i) => i.is_primary) || data.images?.[0];
      setSelectedImage(img || null);
    });
  }, [slug]);

  if (!product) return <Loading />;

  function handleAdd() {
    addItem(
      {
        id: product.id,
        name: product.name,
        slug: product.slug,
        price: product.price,
        primary_image: selectedImage?.image || null,
      },
      qty
    );
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  }

  return (
    <div className="max-w-6xl mx-auto px-6 py-12">
      <Link to="/shop" className="text-sage-600 hover:text-sage-800 text-sm mb-6 inline-block">
        ← Back to shop
      </Link>

      <div className="grid md:grid-cols-2 gap-12">
        {/* Images */}
        <div>
          <div className="aspect-square bg-sage-50 rounded-xl overflow-hidden mb-4">
            {selectedImage ? (
              <img
                src={selectedImage.image}
                alt={selectedImage.alt_text || product.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-sage-300">
                <span className="font-serif italic">no image</span>
              </div>
            )}
          </div>
          {product.images?.length > 1 && (
            <div className="flex gap-2">
              {product.images.map((img) => (
                <button
                  key={img.id}
                  onClick={() => setSelectedImage(img)}
                  className={`w-20 h-20 rounded-lg overflow-hidden border-2 ${
                    selectedImage?.id === img.id ? "border-sage-600" : "border-transparent"
                  }`}
                >
                  <img src={img.image} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div>
          <p className="uppercase tracking-wider text-xs text-amber-dark mb-2">
            {product.category.name}
          </p>
          <h1 className="font-serif text-4xl text-sage-800 mb-3">{product.name}</h1>
          <p className="text-2xl text-amber-dark font-medium mb-6">
            ${Number(product.price).toFixed(2)}
          </p>

          <div className="prose prose-sm text-sage-700 mb-8 whitespace-pre-line">
            {product.description}
          </div>

          {product.is_in_stock ? (
            <>
              <div className="flex items-center gap-4 mb-4">
                <label className="label mb-0">Quantity</label>
                <div className="flex items-center border border-sage-200 rounded-lg">
                  <button
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="px-3 py-1.5 text-sage-700"
                  >
                    −
                  </button>
                  <span className="px-4">{qty}</span>
                  <button
                    onClick={() => setQty((q) => q + 1)}
                    className="px-3 py-1.5 text-sage-700"
                  >
                    +
                  </button>
                </div>
              </div>
              <button onClick={handleAdd} className="btn-primary w-full md:w-auto">
                {added ? "✓ Added to cart" : "Add to cart"}
              </button>
              {product.is_made_to_order && (
                <p className="text-sage-500 text-sm mt-3 italic">
                  Made to order — please allow up to a week for preparation.
                </p>
              )}
            </>
          ) : (
            <p className="text-sage-500 italic">Currently sold out — check back soon.</p>
          )}
        </div>
      </div>
    </div>
  );
}
