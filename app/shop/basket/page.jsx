import Breadcrumbs from "../../breadcrumbs";
import { BasketView } from "../basket";
import { forBasket, shopData } from "../../../lib/shop-data";
import { privatePage } from "../../../lib/shop-meta";

export const metadata = privatePage("Your basket");
export default async function Basket() {
  const { products, shop } = await shopData();
  return (
    <>
      <Breadcrumbs
        links={[
          ["Home", "/"],
          ["Gear shop", "/shop"],
          ["Basket", "/shop/basket"],
        ]}
      />
      <main className="shop-main">
        <h1>Your basket</h1>
        <BasketView products={forBasket(products)} shop={shop} />
      </main>
    </>
  );
}
