"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { ApiInspector } from "@/components/ApiInspector";
import { CartDrawer } from "@/components/CartDrawer";
import { Header } from "@/components/Header";
import { ProductCatalog } from "@/components/ProductCatalog";
import { useStore } from "@/context/StoreContext";
import { apiClient, ApiError } from "@/lib/apiClient";
import type { Product } from "@/types/store";

export default function HomePage() {
  const { state } = useStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
    void fetchProducts();
  }, [fetchProducts]);

  return (
    <div className="app-shell">
      <Header />

      <main className="main-content">
        <div className="container">
          <section className="hero-banner">
            <div>
              <h1>Developer Hardware, Built Layer by Layer</h1>
              <p>
                <strong>Layer 1 (Frontend / Client-Side)</strong>: React &amp; Next.js UI rendering,
                client-side state management (carts, UI toggles, login status), and a typed HTTP API
                client firing live <code>GET</code>, <code>POST</code>, <code>PUT</code>, and{" "}
                <code>DELETE</code> requests. Sign in as <strong>Admin</strong> to test product CRUD.
              </p>
            </div>
            <button
              type="button"
              className="btn"
              onClick={() => void fetchProducts()}
              disabled={loading}
            >
              <RefreshCw size={15} />
              <span>Reload Catalog (GET)</span>
            </button>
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
