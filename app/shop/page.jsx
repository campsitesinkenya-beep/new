import Breadcrumbs from "../breadcrumbs";
import { GearShop } from "../essentials";

export const metadata = {
  title: "Camping gear shop",
  description:
    "Ask Campsites in Kenya about tents, backpacks, dry bags and camp kettles.",
  robots: { index: false, follow: true },
};

export default function ShopPage() {
  return (
    <>
      <Breadcrumbs title="Gear shop" path="/shop" />
      <GearShop />
    </>
  );
}
