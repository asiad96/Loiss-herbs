import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { api } from "../api";
import Loading from "../components/Loading";

export default function OrderConfirmation() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const [order, setOrder] = useState(null);

  useEffect(() => {
    api.get(`/store/orders/public/${id}/`).then(({ data }) => setOrder(data));
  }, [id]);

  if (!order) return <Loading />;

  return (
    <div className="max-w-2xl mx-auto px-6 py-16 text-center">
      <div className="h-16 w-16 bg-sage-100 text-sage-600 rounded-full flex items-center justify-center mx-auto mb-6">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-8 w-8"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
      </div>
      <h1 className="font-serif text-4xl text-sage-800 mb-3">Thank you!</h1>
      <p className="text-sage-600 mb-8">
        Your order <span className="font-medium">#{order.id}</span> has been received.
        A confirmation has been sent to {order.email}.
      </p>

      {params.get("dev") && (
        <div className="bg-amber/10 border border-amber/30 text-amber-dark rounded-lg p-4 text-sm mb-8">
          <strong>Dev mode:</strong> Stripe isn't configured, so the order was marked paid
          automatically. Add Stripe keys to <code>.env</code> to enable real payments.
        </div>
      )}

      <div className="bg-sage-50 rounded-xl p-6 text-left mb-8">
        <h2 className="font-serif text-xl text-sage-800 mb-3">Order summary</h2>
        <div className="space-y-2 text-sm">
          {order.items.map((item) => (
            <div key={item.id} className="flex justify-between">
              <span className="text-sage-700">
                {item.product_name} × {item.quantity}
              </span>
              <span className="text-sage-800">${Number(item.subtotal).toFixed(2)}</span>
            </div>
          ))}
          <div className="border-t border-sage-200 pt-2 mt-2 flex justify-between font-medium text-sage-800">
            <span>Total</span>
            <span>${Number(order.total).toFixed(2)}</span>
          </div>
        </div>
        <div className="mt-6 pt-4 border-t border-sage-200 text-sm text-sage-700">
          <p className="font-medium text-sage-800 mb-1">Shipping to</p>
          <p>{order.full_name}</p>
          <p>{order.shipping_address}</p>
          <p>
            {order.shipping_city}, {order.shipping_postcode}
          </p>
          <p>{order.shipping_country}</p>
        </div>
      </div>

      <Link to="/shop" className="btn-outline">Continue shopping</Link>
    </div>
  );
}
