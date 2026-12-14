"use client";

import { useEffect, useState } from "react";
import { Check, ShieldCheck, ShoppingCart, Star, Truck, X } from "lucide-react";
import { ProductVisual } from "@/components/ProductVisual";
import { useStore } from "@/context/StoreContext";
import type { Product } from "@/types/store";

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
}

export function ProductModal({ product, onClose }: ProductModalProps) {
  const { dispatch } = useStore();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    setQty(1);
    setAdded(false);
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  function handleAddMultiple() {
    if (!product) return;
    for (let i = 0; i < qty; i += 1) {
      dispatch({ type: "ADD_TO_CART", product });
    }
    setAdded(true);
    setTimeout(() => {
      onClose();
      dispatch({ type: "SET_CART_OPEN", open: true });
    }, 350);
  }

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label={product.name}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          autoFocus
          className="btn btn-icon modal-close"
          onClick={onClose}
          aria-label="Close product details"
        >
          <X size={16} aria-hidden="true" />
        </button>

        <div className="modal-grid">
          <div className="modal-media">
            <ProductVisual category={product.category} accent={product.accent} />
            <div className="modal-badges">
              <span className="pill-glass">{product.category}</span>
              {product.badge && <span className="pill-glass">{product.badge}</span>}
            </div>
          </div>

          <div className="modal-body">
            <div className="modal-kicker">SKU · {product.id.replace("prod-", "").toUpperCase()}</div>
            <h2>{product.name}</h2>
            <div className="modal-rating-row">
              <span className="rating-chip">
                <Star size={14} fill="currentColor" /> {product.rating.toFixed(1)}
              </span>
              <span className="stock-text">
                {product.stock > 0 ? `${product.stock} available in stock` : "Currently out of stock"}
              </span>
            </div>

            <div className="modal-price">${product.price.toFixed(2)}</div>
            <p className="modal-desc">{product.description}</p>

            <div className="modal-perks">
              <div><Truck size={15} aria-hidden="true" /> Free express shipping on orders over $250</div>
              <div><ShieldCheck size={15} aria-hidden="true" /> 2-year NovaCare hardware warranty</div>
            </div>

            <div className="modal-actions">
              <div className="qty-stepper">
                <button
                  type="button"
                  className="btn btn-icon"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                >
                  -
                </button>
                <span>{qty}</span>
                <button
                  type="button"
                  className="btn btn-icon"
                  onClick={() => setQty((q) => Math.min(Math.max(1, product.stock), q + 1))}
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>
              <button
                type="button"
                className="btn btn-primary"
                style={{ flex: 1 }}
                disabled={product.stock === 0}
                onClick={handleAddMultiple}
              >
                {added ? <Check size={16} /> : <ShoppingCart size={16} />}
                <span>{added ? "Added to Cart" : `Add ${qty} to Cart · $${(product.price * qty).toFixed(0)}`}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
