"use client";

import { useState } from "react";
import { CheckCircle2, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { apiClient, ApiError } from "@/lib/apiClient";
import type { OrderRecord } from "@/types/store";

interface CartDrawerProps {
  onOrderCompleted: () => void;
}

export function CartDrawer({ onOrderCompleted }: CartDrawerProps) {
  const { state, dispatch, cartSubtotal } = useStore();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastOrder, setLastOrder] = useState<OrderRecord | null>(null);

  if (!state.ui.cartOpen) return null;

  async function handleCheckout() {
    setSubmitting(true);
    setError(null);
    try {
      const response = await apiClient.post<{ order: OrderRecord }>(
        "/api/orders",
        {
          customerName: state.auth.name,
          items: state.cart.map((entry) => ({
            productId: entry.product.id,
            quantity: entry.quantity,
          })),
        },
        `Checkout ${state.cart.length} line item(s)`
      );
      setLastOrder(response.order);
      dispatch({ type: "CLEAR_CART" });
      onOrderCompleted();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Checkout failed.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="drawer-backdrop"
      onClick={() => dispatch({ type: "SET_CART_OPEN", open: false })}
    >
      <aside className="drawer-panel" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <ShoppingBag size={18} />
            <h2>Shopping Cart</h2>
          </div>
          <button
            type="button"
            className="btn btn-icon"
            onClick={() => dispatch({ type: "SET_CART_OPEN", open: false })}
            aria-label="Close cart"
          >
            <X size={16} />
          </button>
        </div>

        <div className="drawer-items">
          {lastOrder && (
            <div
              className="cart-row"
              style={{ borderColor: "var(--success)" }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "var(--success)", fontWeight: 600 }}>
                <CheckCircle2 size={16} />
                <span>Order {lastOrder.id} confirmed!</span>
              </div>
              <div style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
                Total charged: ${lastOrder.total.toFixed(2)} for {lastOrder.customerName}
              </div>
            </div>
          )}

          {state.cart.length === 0 ? (
            <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", marginTop: "12px" }}>
              Your cart is empty. Add hardware from the catalog to test browser cart state and POST checkout.
            </p>
          ) : (
            state.cart.map(({ product, quantity }) => (
              <div key={product.id} className="cart-row">
                <div style={{ display: "flex", justifyContent: "space-between", gap: "10px" }}>
                  <strong>{product.name}</strong>
                  <span>${(product.price * quantity).toFixed(2)}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div className="qty-controls">
                    <button
                      type="button"
                      className="btn btn-icon"
                      onClick={() =>
                        dispatch({
                          type: "UPDATE_CART_QTY",
                          productId: product.id,
                          quantity: quantity - 1,
                        })
                      }
                      aria-label="Decrease quantity"
                    >
                      <Minus size={13} />
                    </button>
                    <span>{quantity}</span>
                    <button
                      type="button"
                      className="btn btn-icon"
                      onClick={() =>
                        dispatch({
                          type: "UPDATE_CART_QTY",
                          productId: product.id,
                          quantity: quantity + 1,
                        })
                      }
                      aria-label="Increase quantity"
                    >
                      <Plus size={13} />
                    </button>
                  </div>
                  <button
                    type="button"
                    className="btn btn-danger btn-icon"
                    onClick={() =>
                      dispatch({ type: "REMOVE_FROM_CART", productId: product.id })
                    }
                    aria-label="Remove item"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="drawer-footer">
          {error && (
            <div style={{ color: "var(--danger)", fontSize: "0.84rem" }}>{error}</div>
          )}
          <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700 }}>
            <span>Subtotal</span>
            <span>${cartSubtotal.toFixed(2)}</span>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            disabled={state.cart.length === 0 || submitting}
            onClick={handleCheckout}
          >
            {submitting ? "Sending POST /api/orders..." : "Place Order (POST)"}
          </button>
        </div>
      </aside>
    </div>
  );
}
