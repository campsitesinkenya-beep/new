import Link from "next/link";
import { Star } from "lucide-react";
import ChipRow from "./chip-row";
import { CampIcon } from "./icons";

// The narrowing choices campers reach for first, one tap from the results.
const picks = [
  ["type", "safari-tented-camps", "Safari tents"],
  ["type", "glamping", "Glamping"],
  ["type", "lakeside-camping", "Lakeside"],
  ["type", "riverside-camping", "Riverside"],
  ["amenity", "parking", "Parking"],
  ["amenity", "wi-fi", "Wi-Fi"],
  ["amenity", "swimming-pool", "Pool"],
  ["amenity", "toilets", "Toilets"],
  ["type", "cabins-and-cottages", "Cabins"],
];
export default function QuickFilters({ params, base, fixed, options }) {
  const bare = !Object.keys(params).some((k) => k !== "sort");
  const href = (key, value, on) => {
    const next = { ...params };
    if (fixed) delete next[fixed];
    const old = (next[key] || "").split(",").filter(Boolean);
    const list = on ? old.filter((x) => x !== value) : [...old, value];
    if (list.length) next[key] = list.join(",");
    else delete next[key];
    const query = new URLSearchParams(next);
    return base + (query.size ? "?" + query : "") + "#stays";
  };
  const top = params.rating === "4.5";
  const rated = { ...params };
  if (fixed) delete rated[fixed];
  if (top) delete rated.rating;
  else rated.rating = "4.5";
  return (
    <ChipRow className="quick-filters" label="Popular filters">
      <Link
        prefetch={false}
        rel="nofollow"
        href={base + "?" + new URLSearchParams(rated) + "#stays"}
        aria-current={top ? "true" : undefined}
      >
        <Star size={17} aria-hidden="true" /> Rated 4.5+
      </Link>
      {picks
        .filter(([key]) => key !== fixed)
        .map(([key, slug, label]) => {
          const item = options[key]?.find((x) => x.slug === slug);
          if (!item) return null;
          const on = params[key]?.split(",").includes(slug);
          return (
            <Link
              prefetch={false}
              rel="nofollow"
              key={slug}
              href={href(key, slug, on)}
              aria-current={on ? "true" : undefined}
            >
              <CampIcon slug={slug} size={17} /> {label}
              {bare && <small>{item.count}</small>}
            </Link>
          );
        })}
    </ChipRow>
  );
}
