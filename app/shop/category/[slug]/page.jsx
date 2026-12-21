import { notFound } from "next/navigation";
import Breadcrumbs from "../../../breadcrumbs";
import Catalogue from "../../catalogue";
import { shopData } from "../../../../lib/shop-data";
import { shopMeta } from "../../../../lib/shop-meta";

const find = async (params) => {
  const [data, { slug }] = await Promise.all([shopData(), params]);
  const category = data.categories.find((c) => c.slug === slug);
  if (!category) notFound();
  return { data, category, path: "/shop/category/" + slug };
};
export async function generateMetadata({ params, searchParams }) {
  const { data, category, path } = await find(params);
  return shopMeta({
    title: category.name + " for camping in Kenya",
    description:
      (category.intro ? category.intro + " " : "") +
      "See " +
      category.name.toLowerCase() +
      ", prices and what is in stock in our Kenya camping gear shop.",
    path,
    open: data.shop.open && !Object.keys(await searchParams).length,
  });
}
export default async function Category({ params, searchParams }) {
  const { data, category, path } = await find(params);
  return (
    <>
      <Breadcrumbs
        links={[
          ["Home", "/"],
          ["Gear shop", "/shop"],
          [category.name, path],
        ]}
      />
      <Catalogue
        data={data}
        p={await searchParams}
        category={category}
        path={path}
      />
    </>
  );
}
