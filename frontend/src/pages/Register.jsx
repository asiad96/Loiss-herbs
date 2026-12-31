import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    username: "",
    email: "",
    password: "",
    password_confirm: "",
  });
  const [errors, setErrors] = useState(null);
  const [loading, setLoading] = useState(false);

  function change(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function submit(e) {
    e.preventDefault();
    setErrors(null);
    setLoading(true);
    try {
      await register(form);
      navigate("/account");
    } catch (err) {
      setErrors(err.response?.data || { detail: "Registration failed." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto px-6 py-16">
      <h1 className="font-serif text-4xl text-sage-800 mb-6 text-center">
        Create an account
      </h1>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">First name</label>
            <input
              name="first_name"
              className="input"
              value={form.first_name}
              onChange={change}
              required
            />
          </div>
          <div>
            <label className="label">Last name</label>
            <input
              name="last_name"
              className="input"
              value={form.last_name}
              onChange={change}
              required
            />
          </div>
        </div>
        <div>
          <label className="label">Username</label>
          <input
            name="username"
            className="input"
            value={form.username}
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
          <label className="label">Password</label>
          <input
            type="password"
            name="password"
            className="input"
            value={form.password}
            onChange={change}
            required
          />
        </div>
        <div>
          <label className="label">Confirm password</label>
          <input
            type="password"
            name="password_confirm"
            className="input"
            value={form.password_confirm}
            onChange={change}
            required
          />
        </div>

        {errors && (
          <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg text-sm space-y-1">
            {Object.entries(errors).map(([field, msgs]) => (
              <p key={field}>
                <strong>{field}:</strong>{" "}
                {Array.isArray(msgs) ? msgs.join(" ") : String(msgs)}
              </p>
            ))}
          </div>
        )}

        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? "Creating account…" : "Create account"}
        </button>
      </form>
      <p className="text-center text-sm text-sage-600 mt-6">
        Already have one?{" "}
        <Link to="/login" className="text-sage-800 underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
