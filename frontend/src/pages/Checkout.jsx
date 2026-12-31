import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

export default function Checkout() {
  const { user } = useAuth();
  const { items, subtotal, clear } = useCart();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const [form, setForm] = useState({
    full_name: user ? `${user.first_name} ${user.last_name}`.trim() : "",
    email: user?.email || "",
    shipping_address: "",
    shipping_city: "",
    shipping_postcode: "",
    shipping_country: "United States",
    notes: "",
  });

  function change(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function submit(e) {
    e.preventDefault();
    if (items.length === 0) return;
    setSubmitting(true);
    setError(null);
    try {
      const { data } = await api.post("/store/checkout/", {
        ...form,
        items: items.map((i) => ({
          product_id: i.product.id,
          quantity: i.quantity,
        })),
      });
      clear();
      // Redirect to Stripe Checkout (or, in dev mode without Stripe keys,
      // straight to the order confirmation page).
      window.location.href = data.checkout_url;
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.response?.data?.detail ||
          JSON.stringify(err.response?.data) ||
          "Something went wrong."
      );
      setSubmitting(false);
    }
  }

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-24 text-center">
        <h1 className="font-serif text-4xl text-sage-800 mb-4">Cart is empty</h1>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-6 py-12">
      <h1 className="font-serif text-4xl text-sage-800 mb-8">Checkout</h1>

      <div className="grid md:grid-cols-5 gap-10">
        <form onSubmit={submit} className="md:col-span-3 space-y-5">
          <h2 className="font-serif text-2xl text-sage-800">Shipping details</h2>

          <div>
            <label className="label">Full name</label>
            <input
              name="full_name"
              className="input"
              value={form.full_name}
              onChange={change}
              required
            />
          </div>
          <div>
            <label className="label">Email</label>
            <input
              type="email"
              name="email"
              className="input"
              value={form.email}
              onChange={change}
              required
            />
          </div>
          <div>
            <label className="label">Shipping address</label>
            <input
              name="shipping_address"
              className="input"
              value={form.shipping_address}
              onChange={change}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">City</label>
              <input
                name="shipping_city"
                className="input"
                value={form.shipping_city}
                onChange={change}
                required
              />
            </div>
            <div>
              <label className="label">Postcode</label>
              <input
                name="shipping_postcode"
                className="input"
                value={form.shipping_postcode}
                onChange={change}
                required
              />
            </div>
          </div>
          <div>
            <label className="label">Country</label>
            <input
              name="shipping_country"
              className="input"
              value={form.shipping_country}
              onChange={change}
              required
            />
          </div>
          <div>
            <label className="label">Notes (optional)</label>
            <textarea
              name="notes"
              className="input"
              rows={3}
              value={form.notes}
              onChange={change}
            />
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          <button type="submit" disabled={submitting} className="btn-primary w-full">
            {submitting ? "Processing…" : "Continue to payment →"}
          </button>
        </form>

        {/* Order summary */}
        <aside className="md:col-span-2">
          <div className="bg-sage-50 rounded-xl p-6 sticky top-24">
            <h2 className="font-serif text-xl text-sage-800 mb-4">Your order</h2>
            <div className="space-y-3 mb-4">
              {items.map((item) => (
                <div
                  key={item.product.id}
                  className="flex justify-between text-sm"
                >
                  <span className="text-sage-700">
                    {item.product.name} × {item.quantity}
                  </span>
                  <span className="text-sage-800 font-medium">
                    ${(Number(item.product.price) * item.quantity).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
            <div className="border-t border-sage-200 pt-4 flex justify-between font-medium text-sage-800">
              <span>Subtotal</span>
              <span>${subtotal.toFixed(2)}</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
