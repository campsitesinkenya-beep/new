import "./shop.css";
import { ShopBar } from "./basket";

export default function ShopLayout({ children }) {
  return (
    <div className="shop">
      <ShopBar />
      {children}
      <nav className="shop-help" aria-label="Shop help">
        <a href="/shop/order">Track an order</a>
        <a href="/shop/delivery">Delivery</a>
        <a href="/shop/returns">Returns and refunds</a>
        <a href="mailto:campsitesinkenya@gmail.com?subject=Gear%20shop%20question">
          Ask us
        </a>
      </nav>
    </div>
  );
}
