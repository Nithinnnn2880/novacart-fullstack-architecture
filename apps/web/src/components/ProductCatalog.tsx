"use client";

import { useMemo, useState } from "react";
import {
  Check,
  Eye,
  LayoutGrid,
  List,
  PackageOpen,
  Pencil,
  Plus,
  ShoppingCart,
  Star,
  Trash2,
} from "lucide-react";
import { ProductModal } from "@/components/ProductModal";
import { ProductVisual } from "@/components/ProductVisual";
import { useStore } from "@/context/StoreContext";
import { apiClient, ApiError } from "@/lib/apiClient";
import type { Product, UiToggles } from "@/types/store";

const CATEGORIES = ["All", "Keyboards", "Audio", "Monitors", "Accessories"] as const;

interface ProductCatalogProps {
  products: Product[];
  loading: boolean;
  onRefresh: () => Promise<void>;
}

export function ProductCatalog({ products, loading, onRefresh }: ProductCatalogProps) {
  const { state, dispatch } = useStore();
  const isAdmin = state.auth.isLoggedIn && state.auth.role === "admin";

  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState<Product["category"]>("Keyboards");
  const [newPrice, setNewPrice] = useState("179");
  const [newStock, setNewStock] = useState("12");
  const [newDesc, setNewDesc] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [justAddedId, setJustAddedId] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const sortedProducts = useMemo(() => {
    const copy = [...products];
    switch (state.ui.sortBy) {
      case "price-asc":
        return copy.sort((a, b) => a.price - b.price);
      case "price-desc":
        return copy.sort((a, b) => b.price - a.price);
      case "rating":
        return copy.sort((a, b) => b.rating - a.rating);
      default:
        return copy;
    }
  }, [products, state.ui.sortBy]);

  function handleQuickAdd(product: Product) {
    dispatch({ type: "ADD_TO_CART", product });
    setJustAddedId(product.id);
    setTimeout(() => {
      setJustAddedId((curr) => (curr === product.id ? null : curr));
    }, 900);
  }

  async function handleCreateProduct(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (!newName.trim()) {
      setFormError("Product name is required.");
      return;
    }

    setBusyId("create");
    try {
      await apiClient.post<{ product: Product }>(
        "/api/products",
        {
          name: newName.trim(),
          category: newCategory,
          price: Number(newPrice),
          stock: Number(newStock),
          description: newDesc.trim() || undefined,
        },
        `Create "${newName.trim()}"`
      );
      setNewName("");
      setNewDesc("");
      await onRefresh();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Failed to create product.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDiscountPrice(product: Product) {
    setBusyId(product.id);
    try {
      const nextPrice = Math.max(19, Math.round(product.price * 0.9));
      await apiClient.put<{ product: Product }>(
        `/api/products/${product.id}`,
        { price: nextPrice },
        `Apply 10% discount on ${product.name}`
      );
      await onRefresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteProduct(product: Product) {
    setBusyId(product.id);
    try {
      await apiClient.del<{ deletedId: string }>(
        `/api/products/${product.id}`,
        `Delete ${product.name}`
      );
      dispatch({ type: "REMOVE_FROM_CART", productId: product.id });
      await onRefresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section id="catalog">
      {/* Admin Create Panel (Demonstrates POST /api/products) */}
      {isAdmin && (
        <form className="admin-panel" onSubmit={handleCreateProduct}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
            <strong>Admin Catalog Manager (POST / PUT / DELETE)</strong>
            <span className="badge badge-warn">Role: Admin</span>
          </div>
          <div className="admin-form-grid">
            <input
              className="field"
              placeholder="Product name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
            <select
              className="field"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as Product["category"])}
            >
              <option value="Keyboards">Keyboards</option>
              <option value="Audio">Audio</option>
              <option value="Monitors">Monitors</option>
              <option value="Accessories">Accessories</option>
            </select>
            <input
              className="field"
              type="number"
              min={1}
              placeholder="Price ($)"
              value={newPrice}
              onChange={(e) => setNewPrice(e.target.value)}
            />
            <input
              className="field"
              type="number"
              min={0}
              placeholder="Stock"
              value={newStock}
              onChange={(e) => setNewStock(e.target.value)}
            />
            <input
              className="field"
              placeholder="Short description"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
            />
            <button
              type="submit"
              className="btn btn-primary"
              disabled={busyId === "create"}
            >
              <Plus size={15} />
              <span>{busyId === "create" ? "Posting..." : "Add Product (POST)"}</span>
            </button>
          </div>
          {formError && (
            <p style={{ color: "var(--danger)", fontSize: "0.84rem", marginTop: "8px" }}>
              {formError}
            </p>
          )}
        </form>
      )}

      {/* Category Filter, Sort & Layout Toolbar */}
      <div className="toolbar">
        <div className="filter-pills">
          {CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              aria-pressed={state.ui.selectedCategory === category}
              className={`pill ${state.ui.selectedCategory === category ? "active" : ""}`}
              onClick={() => dispatch({ type: "SET_CATEGORY", category })}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="toolbar-right">
          <span style={{ fontSize: "0.83rem", color: "var(--text-muted)" }}>
            {loading ? "Loading..." : `${sortedProducts.length} item(s)`}
          </span>

          <select
            className="sort-select"
            aria-label="Sort products"
            value={state.ui.sortBy}
            onChange={(e) =>
              dispatch({ type: "SET_SORT", sortBy: e.target.value as UiToggles["sortBy"] })
            }
          >
            <option value="featured">Sort: Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="rating">Top Rated</option>
          </select>

          <div className="segmented" role="group" aria-label="Layout view">
            <button
              type="button"
              aria-pressed={state.ui.layout === "grid"}
              className={state.ui.layout === "grid" ? "active" : ""}
              onClick={() => dispatch({ type: "SET_LAYOUT", layout: "grid" })}
              aria-label="Grid layout"
              title="Grid layout"
            >
              <LayoutGrid size={15} aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-pressed={state.ui.layout === "list"}
              className={state.ui.layout === "list" ? "active" : ""}
              onClick={() => dispatch({ type: "SET_LAYOUT", layout: "list" })}
              aria-label="List layout"
              title="List layout"
            >
              <List size={15} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Loading Skeletons */}
      {loading && products.length === 0 ? (
        <div className="products-grid">
          {[0, 1, 2, 3, 4, 5].map((idx) => (
            <div key={idx} className="skeleton-card" />
          ))}
        </div>
      ) : sortedProducts.length === 0 ? (
        <div className="empty-state">
          <PackageOpen size={30} />
          <strong>No hardware matched your current filter</strong>
          <p style={{ fontSize: "0.88rem" }}>
            Try clearing your search query or switching back to all categories.
          </p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              dispatch({ type: "SET_CATEGORY", category: "All" });
              dispatch({ type: "SET_SEARCH", query: "" });
            }}
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className={state.ui.layout === "grid" ? "products-grid" : "products-list"}>
          {sortedProducts.map((product) => {
            const isAdded = justAddedId === product.id;
            return (
              <article key={product.id} className="product-card">
                <button
                  type="button"
                  className="product-visual-wrap"
                  onClick={() => setSelectedProduct(product)}
                  aria-label={`View details for ${product.name}`}
                >
                  <ProductVisual category={product.category} accent={product.accent} />
                  <div className="visual-overlay-top">
                    <span className="pill-glass">{product.category}</span>
                    {product.badge && (
                      <span className="pill-glass pill-highlight">{product.badge}</span>
                    )}
                  </div>
                </button>

                <div className="product-body">
                  <div className="product-title-row">
                    <button
                      type="button"
                      className="product-title-btn"
                      onClick={() => setSelectedProduct(product)}
                    >
                      {product.name}
                    </button>
                    <span className="product-price">${product.price}</span>
                  </div>
                  <p className="product-desc">{product.description}</p>
                  <div className="product-meta">
                    <span className="rating-chip">
                      <Star size={13} fill="currentColor" aria-hidden="true" /> {product.rating.toFixed(1)}
                    </span>
                    <span>{product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}</span>
                  </div>

                  <div className="product-actions">
                    <button
                      type="button"
                      className={`btn ${isAdded ? "btn-active" : "btn-primary"}`}
                      style={{ flex: 1 }}
                      disabled={product.stock === 0}
                      onClick={() => handleQuickAdd(product)}
                    >
                      {isAdded ? <Check size={15} aria-hidden="true" /> : <ShoppingCart size={15} aria-hidden="true" />}
                      <span>{isAdded ? "Added" : "Add to Cart"}</span>
                    </button>

                    <button
                      type="button"
                      className="btn btn-icon"
                      onClick={() => setSelectedProduct(product)}
                      title="Quick view details"
                      aria-label={`Quick view ${product.name}`}
                    >
                      <Eye size={15} aria-hidden="true" />
                    </button>

                    {isAdmin && (
                      <>
                        <button
                          type="button"
                          className="btn"
                          disabled={busyId === product.id}
                          onClick={() => handleDiscountPrice(product)}
                          title="PUT /api/products/[id] (-10% price)"
                        >
                          <Pencil size={14} aria-hidden="true" />
                          <span>-10%</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-icon"
                          disabled={busyId === product.id}
                          onClick={() => handleDeleteProduct(product)}
                          title="DELETE /api/products/[id]"
                          aria-label={`Delete ${product.name}`}
                        >
                          <Trash2 size={14} aria-hidden="true" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ProductModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
      />
    </section>
  );
}
