"use client";

import React, { createContext, useContext, useEffect, useReducer } from "react";
import { subscribeApiLogs } from "@/lib/apiClient";
import type {
  CartItem,
  HttpLogEntry,
  Product,
  UiToggles,
  UserRole,
  UserSession,
} from "@/types/store";

interface StoreState {
  cart: CartItem[];
  ui: UiToggles;
  auth: UserSession;
  logs: HttpLogEntry[];
  hydrated: boolean;
}

type StoreAction =
  | { type: "HYDRATE"; payload: Partial<Pick<StoreState, "cart" | "ui" | "auth">> }
  | { type: "ADD_TO_CART"; product: Product }
  | { type: "UPDATE_CART_QTY"; productId: string; quantity: number }
  | { type: "REMOVE_FROM_CART"; productId: string }
  | { type: "CLEAR_CART" }
  | { type: "TOGGLE_THEME" }
  | { type: "SET_LAYOUT"; layout: UiToggles["layout"] }
  | { type: "SET_CART_OPEN"; open: boolean }
  | { type: "SET_INSPECTOR_OPEN"; open: boolean }
  | { type: "SET_CATEGORY"; category: string }
  | { type: "SET_SEARCH"; query: string }
  | { type: "SET_SORT"; sortBy: UiToggles["sortBy"] }
  | { type: "SIGN_IN"; role: Exclude<UserRole, "guest"> }
  | { type: "SIGN_OUT" }
  | { type: "PUSH_LOG"; entry: HttpLogEntry }
  | { type: "CLEAR_LOGS" };

const STORAGE_KEY = "novacart_browser_state_v1";

const DEFAULT_AUTH: UserSession = {
  isLoggedIn: false,
  role: "guest",
  name: "Guest Shopper",
  email: "",
};

const INITIAL_STATE: StoreState = {
  cart: [],
  ui: {
    theme: "dark",
    layout: "grid",
    cartOpen: false,
    inspectorOpen: false,
    selectedCategory: "All",
    searchQuery: "",
    sortBy: "featured",
  },
  auth: DEFAULT_AUTH,
  logs: [],
  hydrated: false,
};

function storeReducer(state: StoreState, action: StoreAction): StoreState {
  switch (action.type) {
    case "HYDRATE":
      return {
        ...state,
        cart: action.payload.cart ?? state.cart,
        ui: action.payload.ui ? { ...state.ui, ...action.payload.ui } : state.ui,
        auth: action.payload.auth ?? state.auth,
        hydrated: true,
      };

    case "ADD_TO_CART": {
      const existing = state.cart.find((item) => item.product.id === action.product.id);
      if (existing) {
        return {
          ...state,
          cart: state.cart.map((item) =>
            item.product.id === action.product.id
              ? { ...item, quantity: Math.min(item.quantity + 1, action.product.stock) }
              : item
          ),
        };
      }
      return {
        ...state,
        cart: [...state.cart, { product: action.product, quantity: 1 }],
      };
    }

    case "UPDATE_CART_QTY":
      if (action.quantity <= 0) {
        return {
          ...state,
          cart: state.cart.filter((item) => item.product.id !== action.productId),
        };
      }
      return {
        ...state,
        cart: state.cart.map((item) =>
          item.product.id === action.productId
            ? { ...item, quantity: Math.min(action.quantity, item.product.stock) }
            : item
        ),
      };

    case "REMOVE_FROM_CART":
      return {
        ...state,
        cart: state.cart.filter((item) => item.product.id !== action.productId),
      };

    case "CLEAR_CART":
      return { ...state, cart: [] };

    case "TOGGLE_THEME":
      return {
        ...state,
        ui: { ...state.ui, theme: state.ui.theme === "dark" ? "light" : "dark" },
      };

    case "SET_LAYOUT":
      return { ...state, ui: { ...state.ui, layout: action.layout } };

    case "SET_CART_OPEN":
      return { ...state, ui: { ...state.ui, cartOpen: action.open } };

    case "SET_INSPECTOR_OPEN":
      return { ...state, ui: { ...state.ui, inspectorOpen: action.open } };

    case "SET_CATEGORY":
      return { ...state, ui: { ...state.ui, selectedCategory: action.category } };

    case "SET_SEARCH":
      return { ...state, ui: { ...state.ui, searchQuery: action.query } };

    case "SET_SORT":
      return { ...state, ui: { ...state.ui, sortBy: action.sortBy } };

    case "SIGN_IN":
      return {
        ...state,
        auth:
          action.role === "admin"
            ? {
                isLoggedIn: true,
                role: "admin",
                name: "Alex Chen (Admin)",
                email: "admin@novacart.dev",
              }
            : {
                isLoggedIn: true,
                role: "customer",
                name: "Maya Patel",
                email: "maya@novacart.dev",
              },
      };

    case "SIGN_OUT":
      return { ...state, auth: DEFAULT_AUTH };

    case "PUSH_LOG":
      return { ...state, logs: [action.entry, ...state.logs].slice(0, 12) };

    case "CLEAR_LOGS":
      return { ...state, logs: [] };

    default:
      return state;
  }
}

interface StoreContextValue {
  state: StoreState;
  dispatch: React.Dispatch<StoreAction>;
  cartCount: number;
  cartSubtotal: number;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(storeReducer, INITIAL_STATE);

  // Restore temporary browser state (cart, UI toggles, login status) from localStorage.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<Pick<StoreState, "cart" | "ui" | "auth">>;
        dispatch({ type: "HYDRATE", payload: parsed });
      } else {
        dispatch({ type: "HYDRATE", payload: {} });
      }
    } catch {
      dispatch({ type: "HYDRATE", payload: {} });
    }
  }, []);

  // Sync browser state changes back to localStorage and update root theme attribute.
  useEffect(() => {
    if (!state.hydrated) return;
    document.documentElement.dataset.theme = state.ui.theme;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          cart: state.cart,
          ui: {
            theme: state.ui.theme,
            layout: state.ui.layout,
            inspectorOpen: state.ui.inspectorOpen,
            sortBy: state.ui.sortBy,
          },
          auth: state.auth,
        })
      );
    } catch {
      // Ignore storage quota errors in restricted browsing modes.
    }
  }, [state.cart, state.ui, state.auth, state.hydrated]);

  // Subscribe to outgoing API Client calls so the developer inspector updates live.
  useEffect(() => {
    return subscribeApiLogs((entry) => {
      dispatch({ type: "PUSH_LOG", entry });
    });
  }, []);

  const cartCount = state.cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = state.cart.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );

  return (
    <StoreContext.Provider value={{ state, dispatch, cartCount, cartSubtotal }}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStore must be used within StoreProvider");
  }
  return ctx;
}
