export type HttpMethod = "GET" | "POST" | "PUT" | "DELETE";

export type UserRole = "guest" | "customer" | "admin";

export interface Product {
  id: string;
  name: string;
  description: string;
  category: "Audio" | "Keyboards" | "Monitors" | "Accessories";
  price: number;
  stock: number;
  rating: number;
  badge?: string;
  accent: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface UserSession {
  isLoggedIn: boolean;
  role: UserRole;
  name: string;
  email: string;
}

export interface UiToggles {
  theme: "dark" | "light";
  layout: "grid" | "list";
  cartOpen: boolean;
  inspectorOpen: boolean;
  selectedCategory: string;
  searchQuery: string;
  sortBy: "featured" | "price-asc" | "price-desc" | "rating";
}

export interface HttpLogEntry {
  id: string;
  method: HttpMethod;
  url: string;
  status: number;
  durationMs: number;
  timestamp: string;
  summary: string;
  edgeCache?: string;
  edgeUpstream?: string;
}

export interface OrderItemSummary {
  productId: string;
  name: string;
  quantity: number;
  unitPrice: number;
}

export interface OrderRecord {
  id: string;
  customerName: string;
  items: OrderItemSummary[];
  total: number;
  createdAt: string;
}
