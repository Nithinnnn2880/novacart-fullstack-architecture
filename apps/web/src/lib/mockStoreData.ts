import type { OrderRecord, Product } from "@/types/store";

const INITIAL_PRODUCTS: Product[] = [
  {
    id: "prod-keychron-q1",
    name: "NovaKey Q1 Pro Mechanical",
    description: "CNC aluminum 75% wireless mechanical keyboard with hot-swap tactile switches.",
    category: "Keyboards",
    price: 199,
    stock: 14,
    rating: 4.9,
    badge: "Best Seller",
    accent: "linear-gradient(135deg, #2563eb, #7c3aed)",
  },
  {
    id: "prod-sony-xm5",
    name: "AeroStudio ANC Headphones",
    description: "Low-latency studio wireless headphones with 35-hour battery and spatial audio.",
    category: "Audio",
    price: 329,
    stock: 9,
    rating: 4.8,
    badge: "New",
    accent: "linear-gradient(135deg, #059669, #0ea5e9)",
  },
  {
    id: "prod-ultrasharp-32",
    name: "Visionary 32\" 4K IPS Hub",
    description: "USB-C 96W power delivery 4K display calibrated for software and design workflows.",
    category: "Monitors",
    price: 649,
    stock: 6,
    rating: 4.9,
    badge: "Pro Pick",
    accent: "linear-gradient(135deg, #4f46e5, #ec4899)",
  },
  {
    id: "prod-magstand-dock",
    name: "Vector Thunderbolt 4 Dock",
    description: "11-in-1 aluminum desktop hub supporting dual 4K displays and 2.5Gb Ethernet.",
    category: "Accessories",
    price: 249,
    stock: 18,
    rating: 4.7,
    accent: "linear-gradient(135deg, #ea580c, #f59e0b)",
  },
  {
    id: "prod-dac-amp",
    name: "Pulse Mini Desktop DAC",
    description: "Balanced USB-C headphone amplifier with precision stepped volume wheel.",
    category: "Audio",
    price: 149,
    stock: 22,
    rating: 4.6,
    accent: "linear-gradient(135deg, #0d9488, #22c55e)",
  },
  {
    id: "prod-lowprofile-65",
    name: "AirType 65% Low-Profile",
    description: "Ultra-slim travel mechanical keyboard with PBT keycaps and tri-mode Bluetooth.",
    category: "Keyboards",
    price: 139,
    stock: 11,
    rating: 4.7,
    accent: "linear-gradient(135deg, #9333ea, #3b82f6)",
  },
];

// Global in-memory store for Layer 1 Next.js route handlers (replaced by Layer 4/5 backend & DB later).
const globalStore = globalThis as typeof globalThis & {
  __novacartProducts?: Product[];
  __novacartOrders?: OrderRecord[];
};

export function getProductsStore(): Product[] {
  if (!globalStore.__novacartProducts) {
    globalStore.__novacartProducts = INITIAL_PRODUCTS.map((item) => ({ ...item }));
  }
  return globalStore.__novacartProducts;
}

export function getOrdersStore(): OrderRecord[] {
  if (!globalStore.__novacartOrders) {
    globalStore.__novacartOrders = [];
  }
  return globalStore.__novacartOrders;
}
