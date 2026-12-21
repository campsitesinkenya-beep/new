import Breadcrumbs from "../../breadcrumbs";
import { shopData } from "../../../lib/shop-data";
import { shopMeta } from "../../../lib/shop-meta";
import { ksh } from "../../../lib/shop";

export async function generateMetadata() {
  const { shop } = await shopData();
  return shopMeta({
    title: "Gear shop delivery in Kenya",
    description:
      "See where our camping gear shop delivers in Kenya, what it costs and how long it takes.",
    path: "/shop/delivery",
    open: shop.open,
  });
}
export default async function Delivery() {
  const { areas, shop } = await shopData();
  return (
    <main className="prose shop-page">
      <Breadcrumbs
        links={[
          ["Home", "/"],
          ["Gear shop", "/shop"],
          ["Delivery", "/shop/delivery"],
        ]}
      />
      <h1>Delivery</h1>
      {areas.length ? (
        <>
          <p>
            Choose your area at checkout. The price below is for the whole
            order, not for each item.
          </p>
          <table>
            <thead>
              <tr>
                <th scope="col">Where</th>
                <th scope="col">Price</th>
                <th scope="col">How long</th>
              </tr>
            </thead>
            <tbody>
              {areas.map((a) => (
                <tr key={a.id}>
                  <th scope="row">{a.name}</th>
                  <td>{a.fee ? ksh(a.fee) : "Free"}</td>
                  <td>{a.time || "Ask us"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      ) : (
        <p>
          We are still setting up delivery. Email us and we will tell you what
          we can do for your area.
        </p>
      )}
      {shop.free_over && (
        <p>Delivery is free when you spend {ksh(shop.free_over)} or more.</p>
      )}
      {shop.pickup && (
        <>
          <h2>Collect it yourself</h2>
          <p>
            You can collect your order for free from {shop.pickup}. Wait for our
            message that it is ready.
          </p>
        </>
      )}
      <h2>What happens after you order</h2>
      <ol>
        <li>We check your order and pack it.</li>
        <li>We call you if we need directions.</li>
        <li>You can see each step on your order page.</li>
      </ol>
      <p>
        Lost your link? <a href="/shop/order">Find your order</a> with your
        order number and phone number.
      </p>
    </main>
  );
}
