"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Minus, Plus, ShoppingBag, Trash2, Truck, X } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { apiClient, ApiError } from "@/lib/apiClient";
import type { OrderRecord } from "@/types/store";

const FREE_SHIPPING_THRESHOLD = 250;

interface CartDrawerProps {
  onOrderCompleted: () => void;
}

export function CartDrawer({ onOrderCompleted }: CartDrawerProps) {
  const { state, dispatch, cartSubtotal } = useStore();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastOrder, setLastOrder] = useState<OrderRecord | null>(null);

  useEffect(() => {
    if (!state.ui.cartOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        dispatch({ type: "SET_CART_OPEN", open: false });
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [state.ui.cartOpen, dispatch]);

  if (!state.ui.cartOpen) return null;

  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - cartSubtotal);
  const shippingProgress = Math.min(100, Math.round((cartSubtotal / FREE_SHIPPING_THRESHOLD) * 100));
  const shippingCost = cartSubtotal === 0 || remainingForFreeShipping === 0 ? 0 : 15;
  const orderTotal = cartSubtotal + shippingCost;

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
      <aside className="drawer-panel" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()} aria-label="Shopping Cart">
        <div className="drawer-header">
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <ShoppingBag size={18} aria-hidden="true" />
            <h2>Your Cart</h2>
          </div>
          <button
            type="button"
            autoFocus
            className="btn btn-icon"
            onClick={() => dispatch({ type: "SET_CART_OPEN", open: false })}
            aria-label="Close cart"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="shipping-meter">
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <Truck size={14} />
            {remainingForFreeShipping === 0 && cartSubtotal > 0 ? (
              <span>You unlocked free express shipping.</span>
            ) : (
              <span>Add ${remainingForFreeShipping.toFixed(0)} more for free express shipping.</span>
            )}
          </div>
          <div className="shipping-track">
            <div className="shipping-fill" style={{ width: `${shippingProgress}%` }} />
          </div>
        </div>

        <div className="drawer-items">
          {lastOrder && (
            <div className="cart-row" style={{ borderColor: "var(--success)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "var(--success)", fontWeight: 600 }}>
                <CheckCircle2 size={16} />
                <span>Order {lastOrder.id} confirmed</span>
              </div>
              <div style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
                Total: ${lastOrder.total.toFixed(2)} for {lastOrder.customerName}
              </div>
            </div>
          )}

          {state.cart.length === 0 ? (
            <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", marginTop: "12px" }}>
              Your cart is empty. Add hardware from the catalog to get started.
            </p>
          ) : (
            state.cart.map(({ product, quantity }) => (
              <div key={product.id} className="cart-row">
                <div style={{ display: "flex", justifyContent: "space-between", gap: "10px" }}>
                  <div>
                    <div style={{ fontWeight: 600 }}>{product.name}</div>
                    <div style={{ fontSize: "0.76rem", color: "var(--text-muted)" }}>
                      {product.category} · ${product.price} each
                    </div>
                  </div>
                  <strong>${(product.price * quantity).toFixed(2)}</strong>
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
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.86rem", color: "var(--text-muted)" }}>
            <span>Subtotal</span>
            <span>${cartSubtotal.toFixed(2)}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.86rem", color: "var(--text-muted)" }}>
            <span>Express Shipping</span>
            <span>{shippingCost === 0 ? "Free" : `$${shippingCost.toFixed(2)}`}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 750, fontSize: "1.02rem" }}>
            <span>Estimated Total</span>
            <span>${orderTotal.toFixed(2)}</span>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            disabled={state.cart.length === 0 || submitting}
            onClick={handleCheckout}
          >
            {submitting ? "Placing Order..." : "Checkout Now"}
          </button>
        </div>
      </aside>
    </div>
  );
}
