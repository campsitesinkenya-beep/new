import {
  Accessibility,
  Backpack,
  BatteryCharging,
  BedDouble,
  Binoculars,
  Bird,
  BriefcaseMedical,
  Camera,
  Caravan,
  CookingPot,
  Dog,
  Droplets,
  Drum,
  Fish,
  FlameKindling,
  Footprints,
  Gem,
  Handshake,
  Heart,
  House,
  Kayak,
  Landmark,
  Leaf,
  Lock,
  Mountain,
  MountainSnow,
  PawPrint,
  PlugZap,
  SailboatIcon,
  Sandwich,
  ShieldUser,
  ShowerHead,
  Signal,
  SquareParking,
  Store,
  Sun,
  Tag,
  Telescope,
  Tent,
  TentTree,
  Toilet,
  Tractor,
  Trash2,
  TreePalm,
  Trees,
  UserRound,
  UsersRound,
  UtensilsCrossed,
  WashingMachine,
  Waves,
  WavesLadder,
  Wifi,
  Bike,
  Sparkles,
} from "lucide-react";

// Drawn for this site on the same 24px grid and round strokes as lucide.
const draw = (name, children) => {
  function Icon({ size = 24, className = "", ...rest }) {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={"lucide " + className}
        aria-hidden="true"
        {...rest}
      >
        {children}
      </svg>
    );
  }
  Icon.displayName = name;
  return Icon;
};

// The logo's tent and fire in one colour.
export function TentMark({ size = 24 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="currentColor"
      aria-hidden="true"
    >
      <path
        d="M32 10 28 3M32 10 36 3M23 60.500h18"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path d="M32 8 3.500 55.500Q3 57 4.800 57H15Q25 44 32 21ZM32 8 60.500 55.500Q61 57 59.200 57H49Q39 44 32 21Z" />
      <path d="M32 55c-6 0-9.600-3.800-9.600-8.500 0-4.900 3.600-6.900 4.700-11.700 1.700 1.100 2.500 2.700 2.600 4.400 2-2.400 2.700-5.600 1.900-9.200 5.500 3.200 10 9.300 10 15.700C41.600 51.300 38 55 32 55Z" />
    </svg>
  );
}
export const Acacia = draw(
  "Acacia",
  <>
    <path d="M2 10c0-2 1.6-3 3.4-2.9C6.300 4.900 8.600 4 11 4.400 13 2.800 16.400 3 17.800 5c2.400-.3 4.200 1.300 4.200 3.300 0 1-.6 1.700-1.600 1.700Z" />
    <path d="M12 21c.4-4-.2-6.500-4.500-11M12.100 16c.6-2.600 2.200-4.300 5-6M8 21h8" />
  </>,
);
export const BellTent = draw(
  "BellTent",
  <>
    <path d="M12 3v2M12 5 3 14v6h18v-6Z" />
    <path d="M3 14c3 1.500 15 1.500 18 0M12 9l-3 11M12 9l3 11" />
  </>,
);
export const SafariJeep = draw(
  "SafariJeep",
  <>
    <path d="M2 17v-5h13l2-4M4 12V5h12M9 12V5" />
    <path d="M15 12h5a2 2 0 0 1 2 2v3h-2M8.500 17h7" />
    <circle cx="6" cy="17.500" r="2.300" />
    <circle cx="18" cy="17.500" r="2.300" />
  </>,
);
export const RooftopTent = draw(
  "RooftopTent",
  <>
    <path d="M5 9 12 3l7 6ZM12 3v6" />
    <path d="M3 17v-3l2.500-2h12l3.500 3v2h-1M9 17.500h6" />
    <circle cx="6.500" cy="18" r="2" />
    <circle cx="17.500" cy="18" r="2" />
  </>,
);
export const River = draw(
  "River",
  <>
    <path d="M9 3c-5 3.500 5 5.500 1 9s-6 4-5 9M16 3c-5 3.500 5 5.500 1 9s-4 4-3 9" />
    <path d="M20.500 8v4M3.500 7v3" />
  </>,
);
export const Firewood = draw(
  "Firewood",
  <>
    <circle cx="6.500" cy="17" r="3.500" />
    <circle cx="17.500" cy="17" r="3.500" />
    <circle cx="12" cy="8" r="3.500" />
    <path d="M6.500 17h.01M17.500 17h.01M12 8h.01M10 17h4" />
  </>,
);
export const Grill = draw(
  "Grill",
  <>
    <path d="M4 10h16a8 6 0 0 1-16 0ZM9 15.500 6.500 21M15 15.500l2.500 5.500M8 18.500h8" />
    <path d="M8 6.500c1-1 0-1.800 1-3M12 6.500c1-1 0-1.800 1-3M16 6.500c1-1 0-1.800 1-3" />
  </>,
);
export const PicnicTable = draw(
  "PicnicTable",
  <>
    <path d="M5 7h14M2 13h20M8.500 7 5 19M15.500 7 19 19" />
  </>,
);
export const Swing = draw(
  "Swing",
  <>
    <path d="M6 4h12M6 4 2.500 20M18 4l3.500 16M9.500 4v10M14.500 4v10M8 14h8" />
  </>,
);
export const Horse = draw(
  "Horse",
  <>
    <path d="M7 21c0-4 3-5 3-8-1.500.8-3 1.300-4.300 1.300C4 14.300 3 13 3.600 11.600L7 6.500 8 3l3 2.200c5 .3 9 4.300 9 9.800v6" />
    <path d="M9 9h.01M14 6.500c-.3 2 .5 3.500 2 4.500M12 21h8" />
  </>,
);
export const Yoga = draw(
  "Yoga",
  <>
    <circle cx="12" cy="5" r="2" />
    <path d="M12 9v5M12 10 6 14.500M12 10l6 4.500M12 14c-3 1-6 2-7 3.500-.7 1.200.2 2.500 1.700 2.500H17.300c1.500 0 2.400-1.300 1.700-2.500-1-1.500-4-2.500-7-3.500Z" />
  </>,
);
export const Carabiner = draw(
  "Carabiner",
  <>
    <path d="M8 13V7a4.500 4.500 0 0 1 9 0v10a4.500 4.500 0 0 1-9 0" />
    <path d="m8 13 2.500-5M8 17v-1" />
  </>,
);
export const ColdShower = draw(
  "ColdShower",
  <>
    <path d="M4 21V7a4 4 0 0 1 8 0M8 9h8" />
    <path d="M16 13v6M13.400 14.500l5.200 3M18.600 14.500l-5.200 3" />
  </>,
);
export const Jerrycan = draw(
  "Jerrycan",
  <>
    <path d="M7 7h8l4 4v8a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2ZM8 7V3h6v4" />
    <path d="M12 11.500c-1.600 2-2.300 2.900-2.300 4a2.300 2.300 0 0 0 4.600 0c0-1.100-.7-2-2.300-4Z" />
  </>,
);
export const Generator = draw(
  "Generator",
  <>
    <path d="M3 8h18v10H3ZM6 18v2M18 18v2M7 8V5h10v3" />
    <path d="m11.500 10.500-2 3h4l-2 3M17 11.500h.01M17 14.500h.01" />
  </>,
);

const bySlug = {
  // camping styles
  "beach-camping": TreePalm,
  "budget-camping": Tag,
  "bush-camping": Acacia,
  "cabins-and-cottages": House,
  "caravan-camping": Caravan,
  "eco-camping": Leaf,
  "family-camping": UsersRound,
  "farm-camping": Tractor,
  "forest-camping": Trees,
  glamping: BellTent,
  "group-camping": Handshake,
  "lakeside-camping": Waves,
  "luxury-camping": Gem,
  "mountain-camping": Mountain,
  "national-park-camping": Landmark,
  "overland-camping": SafariJeep,
  "pet-friendly-camping": Dog,
  "private-campsites": Lock,
  "public-campsites": Tent,
  "riverside-camping": River,
  "romantic-camping": Heart,
  "rooftop-tent-camping": RooftopTent,
  "safari-tented-camps": TentTree,
  "solo-camping": UserRound,
  "tent-camping": Tent,
  "wildlife-camping": PawPrint,
  // facilities
  "accessible-facilities": Accessibility,
  "bbq-facilities": Grill,
  bedding: BedDouble,
  "campfire-area": FlameKindling,
  "campground-shop": Store,
  "camping-equipment-rental": Backpack,
  "charging-stations": BatteryCharging,
  "childrens-playground": Swing,
  "cold-showers": ColdShower,
  "drinking-water": Jerrycan,
  electricity: PlugZap,
  firewood: Firewood,
  "first-aid": BriefcaseMedical,
  generator: Generator,
  "guide-services": Binoculars,
  "hot-showers": ShowerHead,
  kitchen: CookingPot,
  "laundry-facilities": WashingMachine,
  "mobile-network": Signal,
  parking: SquareParking,
  "pet-friendly": Dog,
  "picnic-tables": PicnicTable,
  restaurant: UtensilsCrossed,
  "secure-parking": SquareParking,
  "security-guards": ShieldUser,
  "solar-power": Sun,
  "swimming-access": Droplets,
  "swimming-pool": WavesLadder,
  "tent-rental": Tent,
  toilets: Toilet,
  "waste-disposal": Trash2,
  "wi-fi": Wifi,
  // activities
  birdwatching: Bird,
  "boat-riding": SailboatIcon,
  bonfires: FlameKindling,
  "cultural-experiences": Drum,
  cycling: Bike,
  fishing: Fish,
  "game-drives": SafariJeep,
  hiking: Footprints,
  "horse-riding": Horse,
  kayaking: Kayak,
  "mountain-climbing": MountainSnow,
  "nature-walks": Trees,
  "outdoor-yoga": Yoga,
  photography: Camera,
  picnics: Sandwich,
  "rock-climbing": Carabiner,
  stargazing: Telescope,
  swimming: WavesLadder,
  "team-building": Handshake,
  "water-sports": Waves,
  "wildlife-viewing": Binoculars,
};
export const iconSlugs = Object.keys(bySlug);
export function CampIcon({ slug, ...rest }) {
  const Icon = bySlug[slug] || Sparkles;
  return <Icon aria-hidden="true" {...rest} />;
}
