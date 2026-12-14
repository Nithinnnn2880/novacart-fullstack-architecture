import { StorefrontClient } from "@/components/StorefrontClient";
import { getProductsStore } from "@/lib/mockStoreData";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const initialProducts = getProductsStore();
  return <StorefrontClient initialProducts={initialProducts} />;
}
