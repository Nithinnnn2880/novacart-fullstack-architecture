"use client";

import {
  Activity,
  Moon,
  Search,
  ShoppingCart,
  Sun,
  X,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import type { UserRole } from "@/types/store";

export function Header() {
  const { state, dispatch, cartCount } = useStore();
  const { ui, auth } = state;

  function handleRoleChange(role: UserRole) {
    if (role === "guest") {
      dispatch({ type: "SIGN_OUT" });
    } else {
      dispatch({ type: "SIGN_IN", role });
    }
  }

  return (
    <header className="site-header">
      <div className="header-inner">
        <div className="brand">
          <div className="brand-mark">N</div>
          <div>
            <div className="brand-title">NovaCart</div>
            <div className="brand-sub">Precision Desk Gear</div>
          </div>
        </div>

        <div className="search-box">
          <Search size={16} className="search-icon" aria-hidden="true" />
          <input
            type="search"
            value={ui.searchQuery}
            onChange={(e) => dispatch({ type: "SET_SEARCH", query: e.target.value })}
            placeholder="Search keyboards, headphones, 4K monitors..."
            aria-label="Search products"
          />
          {ui.searchQuery && (
            <button
              type="button"
              className="search-clear"
              onClick={() => dispatch({ type: "SET_SEARCH", query: "" })}
              aria-label="Clear search"
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="header-actions">
          {/* Unified Account Switcher (Guest / Customer / Admin) */}
          <div className="account-switcher" role="group" aria-label="Session Role">
            {(["guest", "customer", "admin"] as const).map((role) => (
              <button
                key={role}
                type="button"
                aria-pressed={auth.role === role}
                className={`role-tab ${auth.role === role ? "active" : ""}`}
                onClick={() => handleRoleChange(role)}
              >
                {role === "guest" ? "Guest" : role === "customer" ? "Shopper" : "Admin"}
              </button>
            ))}
          </div>

          {/* UI Toggle: Live HTTP & State Inspector */}
          <button
            type="button"
            aria-expanded={ui.inspectorOpen}
            className={`btn ${ui.inspectorOpen ? "btn-active" : ""}`}
            onClick={() =>
              dispatch({ type: "SET_INSPECTOR_OPEN", open: !ui.inspectorOpen })
            }
            title="Toggle Layer 1 HTTP & State Inspector"
          >
            <Activity size={15} aria-hidden="true" />
            <span>Dev</span>
            {state.logs.length > 0 && (
              <span className="badge">{state.logs.length}</span>
            )}
          </button>

          {/* UI Toggle: Dark / Light Theme */}
          <button
            type="button"
            aria-pressed={ui.theme === "dark"}
            className="btn btn-icon"
            onClick={() => dispatch({ type: "TOGGLE_THEME" })}
            title="Toggle Dark / Light Theme"
            aria-label="Toggle Theme"
          >
            {ui.theme === "dark" ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
          </button>

          {/* Cart Drawer Toggle */}
          <button
            type="button"
            aria-expanded={ui.cartOpen}
            className="btn btn-primary"
            onClick={() => dispatch({ type: "SET_CART_OPEN", open: true })}
          >
            <ShoppingCart size={16} aria-hidden="true" />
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
