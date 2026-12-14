"use client";

import { useStore } from "@/context/StoreContext";

export function ApiInspector() {
  const { state, dispatch, cartCount, cartSubtotal } = useStore();

  if (!state.ui.inspectorOpen) return null;

  return (
    <section className="inspector-card" aria-label="Client State and API Inspector">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
        <div>
          <h2 style={{ fontSize: "1.05rem" }}>Developer Inspector</h2>
          <p style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
            Live browser state (carts, UI toggles, login status) and HTTP API Client requests (GET, POST, PUT, DELETE).
          </p>
        </div>
        <div style={{ display: "flex", gap: "8px" }}>
          <button
            type="button"
            className="btn"
            onClick={() => dispatch({ type: "CLEAR_LOGS" })}
          >
            Clear Log
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => dispatch({ type: "SET_INSPECTOR_OPEN", open: false })}
          >
            Close
          </button>
        </div>
      </div>

      <div className="inspector-grid">
        {/* Browser State Management Snapshot */}
        <div className="state-list">
          <div className="state-row">
            <span>Login Status</span>
            <strong>
              {state.auth.isLoggedIn ? `${state.auth.name} (${state.auth.role})` : "Guest (Signed Out)"}
            </strong>
          </div>
          <div className="state-row">
            <span>Cart Items / Subtotal</span>
            <strong>
              {cartCount} item(s) · ${cartSubtotal.toFixed(2)}
            </strong>
          </div>
          <div className="state-row">
            <span>UI Toggles (Theme / Layout / Sort)</span>
            <strong>
              {state.ui.theme} · {state.ui.layout} · {state.ui.sortBy}
            </strong>
          </div>
          <div className="state-row">
            <span>Active Filter</span>
            <strong>
              {state.ui.selectedCategory}
              {state.ui.searchQuery ? ` · "${state.ui.searchQuery}"` : ""}
            </strong>
          </div>
        </div>

        {/* HTTP API Client Log */}
        <div className="log-list">
          {state.logs.length === 0 ? (
            <div style={{ color: "var(--text-muted)", fontSize: "0.84rem", padding: "10px" }}>
              No HTTP requests logged yet. Filter products, add an item (Admin), or place an order to inspect live API traffic.
            </div>
          ) : (
            state.logs.map((entry) => (
              <div key={entry.id} className="log-row">
                <span className={`method-pill method-${entry.method}`}>
                  {entry.method}
                </span>
                <span title={entry.summary}>
                  {entry.url} <span style={{ color: "var(--text-muted)" }}>({entry.summary})</span>
                  {entry.edgeCache && (
                    <span className="badge" style={{ marginLeft: "6px" }}>
                      CDN:{entry.edgeCache}
                    </span>
                  )}
                  {entry.edgeUpstream && (
                    <span className="badge" style={{ marginLeft: "6px" }}>
                      {entry.edgeUpstream}
                    </span>
                  )}
                </span>
                <span className={entry.status >= 400 ? "badge badge-warn" : "badge badge-success"}>
                  {entry.status}
                </span>
                <span style={{ color: "var(--text-muted)" }}>{entry.durationMs}ms</span>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
