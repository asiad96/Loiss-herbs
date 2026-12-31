import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../context/AuthContext";
import Loading from "../components/Loading";

export default function Consultations() {
  const [services, setServices] = useState([]);
  const [selectedService, setSelectedService] = useState(null);
  const [date, setDate] = useState("");
  const [slots, setSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState("");
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    api.get("/bookings/services/").then(({ data }) => setServices(data));
  }, []);

  useEffect(() => {
    if (!selectedService || !date) return;
    api
      .get(`/bookings/availability/?date=${date}&service_id=${selectedService.id}`)
      .then(({ data }) => setSlots(data.slots || []));
  }, [selectedService, date]);

  async function submit(e) {
    e.preventDefault();
    if (!user) {
      navigate("/login?next=/consultations");
      return;
    }
    if (!selectedService || !date || !selectedSlot) return;
    setSubmitting(true);
    setStatus(null);
    try {
      await api.post("/bookings/", {
        service: selectedService.id,
        date,
        time: selectedSlot,
        notes,
      });
      setStatus({
        type: "success",
        message: "Booking requested! We'll confirm shortly by email.",
      });
      setSelectedService(null);
      setDate("");
      setSelectedSlot("");
      setNotes("");
    } catch (err) {
      setStatus({
        type: "error",
        message:
          err.response?.data?.detail ||
          JSON.stringify(err.response?.data) ||
          "Something went wrong.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-6 py-12">
      <header className="text-center mb-12">
        <h1 className="font-serif text-5xl text-sage-800">Consultations</h1>
        <p className="text-sage-600 mt-2 max-w-xl mx-auto">
          Personalised video consultations to find a herbal approach tailored to you.
        </p>
      </header>

      {services.length === 0 ? (
        <Loading />
      ) : (
        <>
          <div className="grid md:grid-cols-2 gap-4 mb-10">
            {services.map((s) => (
              <button
                key={s.id}
                onClick={() => setSelectedService(s)}
                className={`text-left p-6 rounded-xl border transition-all ${
                  selectedService?.id === s.id
                    ? "border-sage-600 bg-sage-50 ring-2 ring-sage-200"
                    : "border-sage-100 hover:border-sage-300"
                }`}
              >
                <h3 className="font-serif text-xl text-sage-800">{s.name}</h3>
                <p className="text-sm text-sage-600 mt-1 mb-3">{s.description}</p>
                <div className="flex items-center justify-between">
                  <span className="text-amber-dark font-medium">
                    ${Number(s.price).toFixed(2)}
                  </span>
                  <span className="text-sage-500 text-sm">{s.duration} min</span>
                </div>
              </button>
            ))}
          </div>

          {selectedService && (
            <form onSubmit={submit} className="bg-sage-50 rounded-xl p-6 space-y-5">
              <h2 className="font-serif text-2xl text-sage-800">
                Book — {selectedService.name}
              </h2>

              <div>
                <label className="label">Date</label>
                <input
                  type="date"
                  className="input"
                  value={date}
                  min={new Date().toISOString().slice(0, 10)}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>

              {date && (
                <div>
                  <label className="label">Available times</label>
                  {slots.length === 0 ? (
                    <p className="text-sage-500 text-sm italic">
                      No times available for this date — try another day.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {slots.map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => setSelectedSlot(slot)}
                          className={`px-3 py-1.5 rounded-full text-sm ${
                            selectedSlot === slot
                              ? "bg-sage-600 text-cream"
                              : "bg-white border border-sage-200 text-sage-700 hover:bg-sage-100"
                          }`}
                        >
                          {slot}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="label">Notes (optional)</label>
                <textarea
                  className="input"
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Anything you'd like Lois to know ahead of time?"
                />
              </div>

              {!user && (
                <p className="text-sm text-sage-600 bg-amber/10 border border-amber/30 rounded-lg p-3">
                  You'll need to <Link to="/login?next=/consultations" className="underline">sign in</Link> to book —
                  so you can manage and cancel your bookings later.
                </p>
              )}

              {status && (
                <div
                  className={`rounded-lg p-3 text-sm ${
                    status.type === "success"
                      ? "bg-sage-100 text-sage-800"
                      : "bg-red-50 border border-red-200 text-red-700"
                  }`}
                >
                  {status.message}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || !selectedSlot}
                className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? "Booking…" : "Request booking"}
              </button>
            </form>
          )}
        </>
      )}
    </div>
  );
}
