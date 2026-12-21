import Breadcrumbs from "../../breadcrumbs";
import { shopData } from "../../../lib/shop-data";
import { shopMeta } from "../../../lib/shop-meta";

export async function generateMetadata() {
  const { shop } = await shopData();
  return shopMeta({
    title: "Gear shop returns and refunds",
    description:
      "How to send back an item from our camping gear shop in Kenya and how you get your money back.",
    path: "/shop/returns",
    open: shop.open,
  });
}
export default async function Returns() {
  const { shop } = await shopData();
  return (
    <main className="prose shop-page">
      <Breadcrumbs
        links={[
          ["Home", "/"],
          ["Gear shop", "/shop"],
          ["Returns and refunds", "/shop/returns"],
        ]}
      />
      <h1>Returns and refunds</h1>
      {shop.returns_days ? (
        <>
          <p>
            You have {shop.returns_days} days from the day you get your order to
            tell us you want to send something back.
          </p>
          <h2>If you changed your mind</h2>
          <p>
            Send it back unused, clean and with all its parts. You pay to send
            it back.
          </p>
          <h2>If it is broken, wrong or missing parts</h2>
          <p>
            Tell us and send us a photo. We will change it, fix it or give your
            money back, and we pay to collect it.
          </p>
          <h2>How to send something back</h2>
          <ol>
            <li>
              {shop.phone ? "Call " + shop.phone + " or email" : "Email"}{" "}
              <a href="mailto:campsitesinkenya@gmail.com?subject=Return">
                campsitesinkenya@gmail.com
              </a>{" "}
              with your order number.
            </li>
            <li>We tell you where to send it.</li>
            <li>We check it when it comes back, then return your money.</li>
          </ol>
          <h2>How you get your money back</h2>
          <p>
            If you paid online, the money goes back the same way you paid. Your
            bank or M-PESA may take a few days to show it. If you paid on
            delivery, we agree with you how to send it.
          </p>
        </>
      ) : (
        <p>
          We are still setting up the shop. Email{" "}
          <a href="mailto:campsitesinkenya@gmail.com">
            campsitesinkenya@gmail.com
          </a>{" "}
          if you have a question about something you bought.
        </p>
      )}
      <h2>If you want to cancel</h2>
      <p>
        You can cancel on your <a href="/shop/order">order page</a> until you
        pay or we pack it. After that, contact us.
      </p>
      <p>This page does not take away any rights you have by law.</p>
    </main>
  );
}
