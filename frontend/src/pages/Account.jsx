import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../context/AuthContext";
import Loading from "../components/Loading";

export default function Account() {
  const { user, loading } = useAuth();
  const [orders, setOrders] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [tab, setTab] = useState("orders");

  useEffect(() => {
    if (!user) return;
    api.get("/store/orders/").then(({ data }) => setOrders(data.results || data));
    api.get("/bookings/").then(({ data }) => setBookings(data.results || data));
  }, [user]);

  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" replace />;

  async function cancelBooking(id) {
    if (!confirm("Cancel this booking?")) return;
    await api.patch(`/bookings/${id}/cancel/`);
    const { data } = await api.get("/bookings/");
    setBookings(data.results || data);
  }

  return (
    <div className="max-w-4xl mx-auto px-6 py-12">
      <header className="mb-10">
        <h1 className="font-serif text-4xl text-sage-800">
          Hello, {user.first_name || user.username}
        </h1>
        <p className="text-sage-600 mt-1">Your orders and bookings in one place</p>
      </header>

      <div className="flex gap-6 border-b border-sage-100 mb-8">
        {[
          { id: "orders", label: "Orders" },
          { id: "bookings", label: "Bookings" },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`pb-3 border-b-2 transition-colors ${
              tab === t.id
                ? "border-sage-600 text-sage-800"
                : "border-transparent text-sage-500 hover:text-sage-700"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "orders" && (
        <div>
          {orders.length === 0 ? (
            <p className="text-sage-500 italic">
              You haven't placed any orders yet.{" "}
              <Link to="/shop" className="underline">Visit the shop</Link>.
            </p>
          ) : (
            <div className="space-y-4">
              {orders.map((o) => (
                <div key={o.id} className="bg-white border border-sage-100 rounded-xl p-5">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="font-medium text-sage-800">Order #{o.id}</h3>
                      <p className="text-sm text-sage-500">
                        {new Date(o.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <span className="text-xs uppercase tracking-wider bg-sage-50 text-sage-700 px-3 py-1 rounded-full">
                      {o.status}
                    </span>
                  </div>
                  <div className="text-sm text-sage-700 space-y-1">
                    {o.items.map((i) => (
                      <div key={i.id}>
                        {i.product_name} × {i.quantity}
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 pt-3 border-t border-sage-100 flex justify-between items-center">
                    <span className="font-medium text-sage-800">
                      ${Number(o.total).toFixed(2)}
                    </span>
                    <Link
                      to={`/order/${o.id}`}
                      className="text-sage-600 hover:text-sage-800 text-sm"
                    >
                      View →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "bookings" && (
        <div>
          {bookings.length === 0 ? (
            <p className="text-sage-500 italic">
              No bookings yet.{" "}
              <Link to="/consultations" className="underline">Book a consultation</Link>.
            </p>
          ) : (
            <div className="space-y-4">
              {bookings.map((b) => (
                <div key={b.id} className="bg-white border border-sage-100 rounded-xl p-5">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="font-medium text-sage-800">{b.service_name}</h3>
                      <p className="text-sm text-sage-500">
                        {b.date} at {b.time} ({b.service_duration} min)
                      </p>
                    </div>
                    <span className="text-xs uppercase tracking-wider bg-sage-50 text-sage-700 px-3 py-1 rounded-full">
                      {b.status}
                    </span>
                  </div>
                  {b.video_call_link && b.status === "confirmed" && (
                    <a
                      href={b.video_call_link}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-outline text-sm py-1 inline-block"
                    >
                      Join video call →
                    </a>
                  )}
                  {!["cancelled", "completed"].includes(b.status) && (
                    <button
                      onClick={() => cancelBooking(b.id)}
                      className="text-sm text-red-600 hover:underline ml-3"
                    >
                      Cancel booking
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
