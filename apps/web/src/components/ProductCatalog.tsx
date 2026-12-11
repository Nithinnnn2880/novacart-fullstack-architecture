"use client";

import { useState } from "react";
import { Pencil, Plus, ShoppingCart, Star, Trash2 } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { apiClient, ApiError } from "@/lib/apiClient";
import type { Product } from "@/types/store";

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
  const [formError, setFormError] = useState<string | null>(null);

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
    <section>
      {/* Admin Create Panel (Demonstrates POST /api/products) */}
      {isAdmin && (
        <form className="admin-panel" onSubmit={handleCreateProduct}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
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

      {/* Category Filter Toolbar */}
      <div className="toolbar">
        <div className="filter-pills">
          {CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              className={`pill ${state.ui.selectedCategory === category ? "active" : ""}`}
              onClick={() => dispatch({ type: "SET_CATEGORY", category })}
            >
              {category}
            </button>
          ))}
        </div>
        <span style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>
          {loading ? "Loading catalog..." : `${products.length} product(s) shown`}
        </span>
      </div>

      {/* Product Grid or List */}
      <div className={state.ui.layout === "grid" ? "products-grid" : "products-list"}>
        {products.map((product) => (
          <article key={product.id} className="product-card">
            <div className="product-visual" style={{ background: product.accent }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span
                  style={{
                    fontSize: "0.74rem",
                    padding: "3px 9px",
                    borderRadius: "999px",
                    background: "rgba(15, 23, 42, 0.45)",
                  }}
                >
                  {product.category}
                </span>
                {product.badge && (
                  <span
                    style={{
                      fontSize: "0.72rem",
                      fontWeight: 700,
                      padding: "3px 9px",
                      borderRadius: "999px",
                      background: "rgba(255, 255, 255, 0.22)",
                    }}
                  >
                    {product.badge}
                  </span>
                )}
              </div>
              <div style={{ fontSize: "0.78rem", opacity: 0.9 }}>
                SKU · {product.id.replace("prod-", "").toUpperCase()}
              </div>
            </div>

            <div className="product-body">
              <div className="product-title-row">
                <h3 className="product-title">{product.name}</h3>
                <span className="product-price">${product.price}</span>
              </div>
              <p className="product-desc">{product.description}</p>
              <div className="product-meta">
                <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                  <Star size={13} fill="currentColor" /> {product.rating.toFixed(1)}
                </span>
                <span>{product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}</span>
              </div>

              <div className="product-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ flex: 1 }}
                  disabled={product.stock === 0}
                  onClick={() => dispatch({ type: "ADD_TO_CART", product })}
                >
                  <ShoppingCart size={15} />
                  <span>Add to Cart</span>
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
                      <Pencil size={14} />
                      <span>-10% (PUT)</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger"
                      disabled={busyId === product.id}
                      onClick={() => handleDeleteProduct(product)}
                      title="DELETE /api/products/[id]"
                    >
                      <Trash2 size={14} />
                    </button>
                  </>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
