import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

function CartIcon({ count }) {
  return (
    <div className="relative">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        className="h-6 w-6"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1.75}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2 8h14M10 21a1 1 0 11-2 0 1 1 0 012 0zm9 0a1 1 0 11-2 0 1 1 0 012 0z"
        />
      </svg>
      {count > 0 && (
        <span className="absolute -top-2 -right-2 bg-amber text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
          {count}
        </span>
      )}
    </div>
  );
}

function HamburgerIcon({ open }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="h-6 w-6"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.75}
    >
      {open ? (
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
      ) : (
        <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
      )}
    </svg>
  );
}

export default function Layout() {
  const { user, logout } = useAuth();
  const { count } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  // Close the menu whenever the route changes.
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  const linkClass = ({ isActive }) =>
    `px-1 py-0.5 transition-colors ${
      isActive ? "text-sage-700 border-b-2 border-sage-600" : "text-sage-800 hover:text-sage-600"
    }`;

  const mobileLinkClass = ({ isActive }) =>
    `block py-3 px-4 rounded-lg text-lg transition-colors ${
      isActive ? "bg-sage-50 text-sage-800" : "text-sage-700 hover:bg-sage-50"
    }`;

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-cream/90 backdrop-blur-sm border-b border-sage-100 sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 group">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="currentColor"
              className="h-8 w-8 text-sage-600"
            >
              <path d="M17 8C8 10 5.9 16.17 3.82 21.34l1.89.66.95-2.3c.48.17.98.3 1.34.3C19 20 22 3 22 3c-1 2-8 2.25-13 3.25S2 11.5 2 13.5s1.75 3.75 1.75 3.75C7 8 17 8 17 8z" />
            </svg>
            <span className="font-serif text-2xl text-sage-800 group-hover:text-sage-600 transition-colors">
              Lois's Herbs
            </span>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-8 text-sm">
            <NavLink to="/shop" className={linkClass}>Shop</NavLink>
            <NavLink to="/blog" className={linkClass}>Blog</NavLink>
            <NavLink to="/consultations" className={linkClass}>Consultations</NavLink>
            {user ? (
              <>
                <NavLink to="/account" className={linkClass}>Account</NavLink>
                <button onClick={logout} className="text-sage-600 hover:text-sage-800 text-sm">
                  Sign out
                </button>
              </>
            ) : (
              <NavLink to="/login" className={linkClass}>Sign in</NavLink>
            )}
            <Link to="/cart" aria-label="Cart" className="text-sage-700 hover:text-sage-900">
              <CartIcon count={count} />
            </Link>
          </nav>

          {/* Mobile controls */}
          <div className="md:hidden flex items-center gap-4">
            <Link to="/cart" aria-label="Cart" className="text-sage-700">
              <CartIcon count={count} />
            </Link>
            <button
              onClick={() => setMenuOpen((o) => !o)}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              className="text-sage-800"
            >
              <HamburgerIcon open={menuOpen} />
            </button>
          </div>
        </div>

        {/* Mobile menu panel */}
        {menuOpen && (
          <div className="md:hidden border-t border-sage-100 bg-cream">
            <nav className="max-w-6xl mx-auto px-4 py-3 flex flex-col gap-1">
              <NavLink to="/shop" className={mobileLinkClass}>Shop</NavLink>
              <NavLink to="/blog" className={mobileLinkClass}>Blog</NavLink>
              <NavLink to="/consultations" className={mobileLinkClass}>Consultations</NavLink>
              {user ? (
                <>
                  <NavLink to="/account" className={mobileLinkClass}>Account</NavLink>
                  <button
                    onClick={logout}
                    className="block py-3 px-4 rounded-lg text-lg text-left text-sage-700 hover:bg-sage-50"
                  >
                    Sign out
                  </button>
                </>
              ) : (
                <>
                  <NavLink to="/login" className={mobileLinkClass}>Sign in</NavLink>
                  <NavLink to="/register" className={mobileLinkClass}>Create account</NavLink>
                </>
              )}
            </nav>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-forest text-cream mt-16">
        <div className="max-w-6xl mx-auto px-6 py-12 grid md:grid-cols-3 gap-8">
          <div>
            <h3 className="font-serif text-xl mb-3">Lois's Herbs</h3>
            <p className="text-cream/80 text-sm leading-relaxed">
              Hand-crafted herbal remedies, teas, and tinctures from a practicing herbalist.
            </p>
          </div>
          <div>
            <h4 className="font-medium mb-3">Shop</h4>
            <ul className="space-y-1.5 text-sm text-cream/80">
              <li><Link to="/shop" className="hover:text-cream">All products</Link></li>
              <li><Link to="/blog" className="hover:text-cream">Blog</Link></li>
              <li><Link to="/consultations" className="hover:text-cream">Book a consultation</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-medium mb-3">Account</h4>
            <ul className="space-y-1.5 text-sm text-cream/80">
              {user ? (
                <li><Link to="/account" className="hover:text-cream">My account</Link></li>
              ) : (
                <>
                  <li><Link to="/login" className="hover:text-cream">Sign in</Link></li>
                  <li><Link to="/register" className="hover:text-cream">Create account</Link></li>
                </>
              )}
            </ul>
          </div>
        </div>
        <div className="border-t border-cream/10 text-center py-4 text-xs text-cream/60">
          © {new Date().getFullYear()} Lois's Herbs. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
