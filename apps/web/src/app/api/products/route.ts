import { NextRequest, NextResponse } from "next/server";
import { getProductsStore } from "@/lib/mockStoreData";
import type { Product } from "@/types/store";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category");
  const query = searchParams.get("q")?.trim().toLowerCase() ?? "";

  let products = getProductsStore();

  if (category && category !== "All") {
    products = products.filter((item) => item.category === category);
  }

  if (query) {
    products = products.filter(
      (item) =>
        item.name.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query)
    );
  }

  return NextResponse.json({ products });
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as Partial<Product>;

  if (!body.name || !body.category || typeof body.price !== "number") {
    return NextResponse.json(
      { error: "Missing required fields: name, category, and numeric price." },
      { status: 400 }
    );
  }

  const accents: Record<Product["category"], string> = {
    Audio: "linear-gradient(135deg, #059669, #0ea5e9)",
    Keyboards: "linear-gradient(135deg, #2563eb, #7c3aed)",
    Monitors: "linear-gradient(135deg, #4f46e5, #ec4899)",
    Accessories: "linear-gradient(135deg, #ea580c, #f59e0b)",
  };

  const newProduct: Product = {
    id: `prod-${Date.now().toString(36)}`,
    name: body.name.trim(),
    description:
      body.description?.trim() || "Newly added storefront hardware product.",
    category: body.category,
    price: Math.max(1, Number(body.price)),
    stock: typeof body.stock === "number" ? Math.max(0, body.stock) : 10,
    rating: 5.0,
    badge: body.badge?.trim() || "New",
    accent: accents[body.category] ?? accents.Accessories,
  };

  const store = getProductsStore();
  store.unshift(newProduct);

  return NextResponse.json({ product: newProduct }, { status: 201 });
}
