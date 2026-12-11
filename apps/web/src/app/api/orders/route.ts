import { NextRequest, NextResponse } from "next/server";
import { getOrdersStore, getProductsStore } from "@/lib/mockStoreData";
import type { OrderItemSummary, OrderRecord } from "@/types/store";

interface CheckoutRequestBody {
  customerName?: string;
  items?: Array<{ productId: string; quantity: number }>;
}

export async function GET() {
  return NextResponse.json({ orders: getOrdersStore() });
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as CheckoutRequestBody;
  if (!body.items || body.items.length === 0) {
    return NextResponse.json(
      { error: "Cart is empty. Add items before checking out." },
      { status: 400 }
    );
  }

  const products = getProductsStore();
  const orderItems: OrderItemSummary[] = [];
  let total = 0;

  for (const requested of body.items) {
    const product = products.find((p) => p.id === requested.productId);
    if (!product) {
      return NextResponse.json(
        { error: `Product ${requested.productId} no longer exists.` },
        { status: 404 }
      );
    }
    if (requested.quantity <= 0 || product.stock < requested.quantity) {
      return NextResponse.json(
        { error: `Insufficient stock for ${product.name}.` },
        { status: 409 }
      );
    }
    product.stock -= requested.quantity;
    orderItems.push({
      productId: product.id,
      name: product.name,
      quantity: requested.quantity,
      unitPrice: product.price,
    });
    total += product.price * requested.quantity;
  }

  const order: OrderRecord = {
    id: `ord-${Date.now().toString(36).toUpperCase()}`,
    customerName: body.customerName?.trim() || "Guest Shopper",
    items: orderItems,
    total,
    createdAt: new Date().toISOString(),
  };

  getOrdersStore().unshift(order);
  return NextResponse.json({ order }, { status: 201 });
}
