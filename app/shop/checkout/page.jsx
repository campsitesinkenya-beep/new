import Breadcrumbs from "../../breadcrumbs";
import Checkout from "../checkout";
import { config } from "../../api/paystack/server";
import { forBasket, shopData } from "../../../lib/shop-data";
import { privatePage } from "../../../lib/shop-meta";

export const metadata = privatePage("Checkout");
export default async function CheckoutPage() {
  const { products, areas, shop } = await shopData();
  return (
    <>
      <Breadcrumbs
        links={[
          ["Home", "/"],
          ["Gear shop", "/shop"],
          ["Basket", "/shop/basket"],
          ["Checkout", "/shop/checkout"],
        ]}
      />
      <main className="shop-main">
        <h1>Checkout</h1>
        <Checkout
          products={forBasket(products)}
          areas={areas}
          shop={shop}
          online={Boolean(config())}
        />
      </main>
    </>
  );
}
