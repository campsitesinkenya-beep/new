import Breadcrumbs from "../../breadcrumbs";
import Tracker from "../tracker";
import { shopData } from "../../../lib/shop-data";
import { privatePage } from "../../../lib/shop-meta";

export const metadata = privatePage("Track your order");
export default async function OrderPage() {
  const { shop } = await shopData();
  return (
    <>
      <Breadcrumbs
        links={[
          ["Home", "/"],
          ["Gear shop", "/shop"],
          ["Track an order", "/shop/order"],
        ]}
      />
      <main className="shop-main">
        <h1>Your order</h1>
        <Tracker shop={shop} />
      </main>
    </>
  );
}
