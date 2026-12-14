"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, RefreshCw, ShieldCheck, Sparkles, Star, Truck } from "lucide-react";
import { ApiInspector } from "@/components/ApiInspector";
import { CartDrawer } from "@/components/CartDrawer";
import { Header } from "@/components/Header";
import { ProductCatalog } from "@/components/ProductCatalog";
import { ProductVisual } from "@/components/ProductVisual";
import { useStore } from "@/context/StoreContext";
import { apiClient, ApiError } from "@/lib/apiClient";
import type { Product } from "@/types/store";

interface StorefrontClientProps {
  initialProducts: Product[];
}

export function StorefrontClient({ initialProducts }: StorefrontClientProps) {
  const { state, dispatch } = useStore();
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isInitialMount = useRef(true);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (state.ui.selectedCategory !== "All") {
        params.set("category", state.ui.selectedCategory);
      }
      if (state.ui.searchQuery.trim()) {
        params.set("q", state.ui.searchQuery.trim());
      }
      const queryString = params.toString();
      const path = queryString ? `/api/products?${queryString}` : "/api/products";

      const data = await apiClient.get<{ products: Product[] }>(
        path,
        `Fetch catalog (${state.ui.selectedCategory})`
      );
      setProducts(data.products);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load products.");
    } finally {
      setLoading(false);
    }
  }, [state.ui.selectedCategory, state.ui.searchQuery]);

  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      if (state.ui.selectedCategory === "All" && !state.ui.searchQuery.trim()) {
        return;
      }
    }
    void fetchProducts();
  }, [fetchProducts, state.ui.selectedCategory, state.ui.searchQuery]);

  const spotlight = products[0] ?? initialProducts[0];

  return (
    <div className="app-shell">
      <Header />

      <main className="main-content">
        <div className="container">
          <section className="hero-showcase">
            <div className="hero-copy">
              <div className="hero-kicker">
                <Sparkles size={13} aria-hidden="true" />
                <span>2026 Studio Desk Collection</span>
              </div>
              <h1>Precision Hardware Built for Deep Work</h1>
              <p>
                Tactile mechanical keyboards, calibrated 4K USB-C displays, and studio audio gear
                tested for engineering and creative desks.
              </p>

              <div className="hero-cta-row">
                <a href="#catalog" className="btn btn-primary" style={{ textDecoration: "none" }}>
                  <span>Shop Catalog</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </a>
                <button
                  type="button"
                  className="btn"
                  onClick={() => dispatch({ type: "SET_CATEGORY", category: "Keyboards" })}
                >
                  Browse Keyboards
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() => void fetchProducts()}
                  disabled={loading}
                  title="Refresh catalog from API"
                >
                  <RefreshCw size={14} aria-hidden="true" />
                  <span>Sync</span>
                </button>
              </div>

              <div className="hero-trust">
                <span><Star size={14} aria-hidden="true" /> 4.8 average rating</span>
                <span><Truck size={14} aria-hidden="true" /> Free shipping over $250</span>
                <span><ShieldCheck size={14} aria-hidden="true" /> 2-year hardware warranty</span>
              </div>
            </div>

            {spotlight && (
              <div className="spotlight-card">
                <ProductVisual category={spotlight.category} accent={spotlight.accent} />
                <div className="spotlight-body">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span className="badge">Featured Drop</span>
                    <span className="rating-chip">
                      <Star size={13} fill="currentColor" aria-hidden="true" /> {spotlight.rating.toFixed(1)}
                    </span>
                  </div>
                  <strong>{spotlight.name}</strong>
                  <div style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
                    {spotlight.description}
                  </div>
                  <div className="spotlight-footer">
                    <span style={{ fontSize: "1.15rem", fontWeight: 800 }}>
                      ${spotlight.price}
                    </span>
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={spotlight.stock === 0}
                      onClick={() => dispatch({ type: "ADD_TO_CART", product: spotlight })}
                    >
                      Quick Add
                    </button>
                  </div>
                </div>
              </div>
            )}
          </section>

          {error && (
            <div
              className="admin-panel"
              style={{ borderColor: "var(--danger)", color: "var(--danger)" }}
            >
              {error}
            </div>
          )}

          <ProductCatalog
            products={products}
            loading={loading}
            onRefresh={fetchProducts}
          />

          <ApiInspector />
        </div>
      </main>

      <CartDrawer onOrderCompleted={() => void fetchProducts()} />
    </div>
  );
}
