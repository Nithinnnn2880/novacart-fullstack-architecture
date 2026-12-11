"use client";

import {
  Activity,
  LayoutGrid,
  List,
  LogIn,
  LogOut,
  Moon,
  Search,
  Shield,
  ShoppingCart,
  Sun,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";

export function Header() {
  const { state, dispatch, cartCount } = useStore();
  const { ui, auth } = state;

  return (
    <header className="site-header">
      <div className="header-inner">
        <div className="brand">
          <div className="brand-mark">N</div>
          <div>
            <div className="brand-title">NovaCart</div>
            <div className="brand-sub">Layer 1 · Frontend (Client-Side)</div>
          </div>
        </div>

        <div className="search-box">
          <Search size={16} className="search-icon" />
          <input
            type="search"
            value={ui.searchQuery}
            onChange={(e) => dispatch({ type: "SET_SEARCH", query: e.target.value })}
            placeholder="Search keyboards, audio, displays..."
            aria-label="Search products"
          />
        </div>

        <div className="header-actions">
          {/* UI Toggle: Dark / Light Theme */}
          <button
            type="button"
            className="btn btn-icon"
            onClick={() => dispatch({ type: "TOGGLE_THEME" })}
            title="Toggle Dark / Light Theme"
            aria-label="Toggle Theme"
          >
            {ui.theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
          </button>

          {/* UI Toggle: Grid / List View */}
          <button
            type="button"
            className="btn btn-icon"
            onClick={() =>
              dispatch({
                type: "SET_LAYOUT",
                layout: ui.layout === "grid" ? "list" : "grid",
              })
            }
            title="Switch Grid / List Layout"
            aria-label="Toggle Layout"
          >
            {ui.layout === "grid" ? <List size={16} /> : <LayoutGrid size={16} />}
          </button>

          {/* UI Toggle: HTTP & State Inspector */}
          <button
            type="button"
            className="btn"
            onClick={() =>
              dispatch({ type: "SET_INSPECTOR_OPEN", open: !ui.inspectorOpen })
            }
          >
            <Activity size={15} />
            <span>Inspector</span>
          </button>

          {/* Login Status Toggle (Browser Session State) */}
          {auth.isLoggedIn ? (
            <button
              type="button"
              className="btn"
              onClick={() => dispatch({ type: "SIGN_OUT" })}
              title={`Signed in as ${auth.name} (${auth.role})`}
            >
              <Shield size={15} />
              <span>{auth.role === "admin" ? "Admin" : "Customer"}</span>
              <LogOut size={14} />
            </button>
          ) : (
            <div style={{ display: "flex", gap: "6px" }}>
              <button
                type="button"
                className="btn"
                onClick={() => dispatch({ type: "SIGN_IN", role: "customer" })}
              >
                <LogIn size={15} />
                <span>Customer Login</span>
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => dispatch({ type: "SIGN_IN", role: "admin" })}
              >
                <Shield size={15} />
                <span>Admin Login</span>
              </button>
            </div>
          )}

          {/* Cart Drawer Toggle */}
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => dispatch({ type: "SET_CART_OPEN", open: true })}
          >
            <ShoppingCart size={16} />
            <span>Cart</span>
            <span
              className="badge"
              style={{ background: "rgba(255,255,255,0.22)", color: "#fff" }}
            >
              {cartCount}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
