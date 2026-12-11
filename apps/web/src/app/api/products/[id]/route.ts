import { NextRequest, NextResponse } from "next/server";
import { getProductsStore } from "@/lib/mockStoreData";
import type { Product } from "@/types/store";

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = (await req.json()) as Partial<Product>;
  const store = getProductsStore();
  const index = store.findIndex((item) => item.id === id);

  if (index === -1) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  const current = store[index];
  const updated: Product = {
    ...current,
    name: typeof body.name === "string" && body.name.trim() ? body.name.trim() : current.name,
    description:
      typeof body.description === "string" && body.description.trim()
        ? body.description.trim()
        : current.description,
    price:
      typeof body.price === "number" && body.price > 0
        ? body.price
        : current.price,
    stock:
      typeof body.stock === "number" && body.stock >= 0
        ? body.stock
        : current.stock,
  };

  store[index] = updated;
  return NextResponse.json({ product: updated });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const store = getProductsStore();
  const index = store.findIndex((item) => item.id === id);

  if (index === -1) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  const [removed] = store.splice(index, 1);
  return NextResponse.json({ deletedId: removed.id });
}
