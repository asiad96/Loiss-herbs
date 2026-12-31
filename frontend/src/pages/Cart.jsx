import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext";

export default function Cart() {
  const { items, updateQuantity, removeItem, subtotal } = useCart();

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-24 text-center">
        <h1 className="font-serif text-4xl text-sage-800 mb-4">Your cart is empty</h1>
        <p className="text-sage-600 mb-8">
          Add a few remedies from the shop and come back.
        </p>
        <Link to="/shop" className="btn-primary">Browse the shop</Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-6 py-12">
      <h1 className="font-serif text-4xl text-sage-800 mb-8">Your cart</h1>

      <div className="divide-y divide-sage-100 border-y border-sage-100">
        {items.map((item) => (
          <div
            key={item.product.id}
            className="py-6 grid grid-cols-[auto,1fr,auto] md:flex md:items-center gap-4"
          >
            <div className="w-20 h-20 rounded-lg bg-sage-50 overflow-hidden shrink-0 row-span-2">
              {item.product.primary_image && (
                <img
                  src={item.product.primary_image}
                  alt={item.product.name}
                  className="w-full h-full object-cover"
                />
              )}
            </div>
            <div className="md:flex-1 min-w-0">
              <Link
                to={`/shop/${item.product.slug}`}
                className="font-serif text-lg text-sage-800 hover:text-sage-600 block truncate"
              >
                {item.product.name}
              </Link>
              <p className="text-amber-dark text-sm mt-0.5">
                ${Number(item.product.price).toFixed(2)}
              </p>
            </div>
            <button
              onClick={() => removeItem(item.product.id)}
              className="text-sage-400 hover:text-red-500 text-2xl leading-none md:order-last self-start"
              aria-label="Remove"
            >
              ×
            </button>
            <div className="col-span-2 md:col-auto flex items-center justify-between md:justify-start gap-4">
              <div className="flex items-center border border-sage-200 rounded-lg">
                <button
                  onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                  className="px-2.5 py-1 text-sage-700"
                >
                  −
                </button>
                <span className="px-3 text-sm">{item.quantity}</span>
                <button
                  onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                  className="px-2.5 py-1 text-sage-700"
                >
                  +
                </button>
              </div>
              <div className="md:w-20 text-right font-medium text-sage-800">
                ${(Number(item.product.price) * item.quantity).toFixed(2)}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 flex flex-col md:flex-row md:justify-end md:items-center gap-4">
        <div className="text-right md:mr-auto">
          <p className="text-sage-600 text-sm">Subtotal</p>
          <p className="font-serif text-3xl text-sage-800">${subtotal.toFixed(2)}</p>
          <p className="text-xs text-sage-500 mt-1">Shipping calculated at checkout.</p>
        </div>
        <Link to="/checkout" className="btn-primary">Continue to checkout →</Link>
      </div>
    </div>
  );
}
