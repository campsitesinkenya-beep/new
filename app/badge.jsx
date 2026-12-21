// Badges drawn as stitched camp patches. Every patch shares one 100 unit box.
const shapes = {
  shield: "M50 4 90 15V50Q90 80 50 96 10 80 10 50V15Z",
  circle: "M50 5A45 45 0 1 1 50 95 45 45 0 1 1 50 5Z",
  hexagon: "M50 4 90 27V73L50 96 10 73V27Z",
  arch: "M12 94V46A38 38 0 0 1 88 46V94Q88 96 86 96H14Q12 96 12 94Z",
};
export const art = {
  "top-pick": (
    <>
      <circle cx="50" cy="40" r="15" />
      <path d="M50 14v6M30 21l4 5M70 21l-4 5M24 38h6M70 38h6" data-line="" />
      <path d="M18 74 50 46 82 74Z" data-back="" />
      <path d="M26 74 50 50 74 74H60L50 60 40 74Z" />
    </>
  ),
  "warm-welcome": (
    <>
      <path d="M50 68c-12 0-18-7-18-16 0-10 7-14 9-23 3 2 5 5 5 9 4-5 5-11 4-18 10 6 18 18 18 31 0 10-7 17-18 17Z" />
      <path
        d="M50 68c-5 0-8-3-8-8 0-6 5-8 7-14 6 4 10 9 10 15 0 4-4 7-9 7Z"
        data-back=""
      />
      <path d="M30 80 70 72M30 72 70 80" data-line="thick" />
    </>
  ),
  stargazer: (
    <>
      <path d="M61 21A19 19 0 1 0 76 47 16 16 0 0 1 61 21Z" />
      <path d="m30 24 2.500 5.500L38 32l-5.500 2.500L30 40l-2.500-5.500L22 32l5.500-2.500ZM36 50l1.700 3.300L41 55l-3.300 1.700L36 60l-1.700-3.300L31 55l3.300-1.700Z" />
      <path d="M34 82 50 63 66 82H57L50 72 43 82Z" />
    </>
  ),
  "sunrise-view": (
    <>
      <path d="M30 60a20 20 0 0 1 40 0Z" />
      <path d="M50 22v9M27 32l6 7M73 32l-6 7M18 52h7M75 52h7" data-line="" />
      <path d="M22 68h56M28 77h44M36 86h28" data-line="" />
    </>
  ),
  "wild-neighbour": (
    <>
      <path d="M50 46c11 0 21 11 21 21 0 7-6 10-11 9-4-1-6-2-10-2s-6 1-10 2c-5 1-11-2-11-9 0-10 10-21 21-21Z" />
      <ellipse cx="25" cy="46" rx="6" ry="8" transform="rotate(-24 25 46)" />
      <ellipse cx="41" cy="31" rx="6.500" ry="9" transform="rotate(-8 41 31)" />
      <ellipse cx="59" cy="31" rx="6.500" ry="9" transform="rotate(8 59 31)" />
      <ellipse cx="75" cy="46" rx="6" ry="8" transform="rotate(24 75 46)" />
    </>
  ),
  "family-favourite": (
    <>
      <path d="M18 72 42 28 66 72H51L42 53 33 72Z" />
      <path d="M52 72 68 44 84 72H74L68 61 62 72Z" data-ring="" />
      <path d="M22 80h56" data-line="" />
      <path d="M66 22c3-4 9-2 9 3 0 4-5 7-9 10-4-3-9-6-9-10 0-5 6-7 9-3Z" />
    </>
  ),
  "green-camp": (
    <>
      <path d="M26 62C22 36 44 22 76 22c2 34-14 52-40 48Z" />
      <path d="M22 80C32 62 44 50 62 36" data-line="back" />
      <path d="M22 80C25 74 29 68 33 63" data-line="" />
    </>
  ),
  "hidden-gem": (
    <>
      <path d="M36 28h28l11 14-25 30-25-30Z" />
      <path d="M25 42h50M36 28l7 14 7 28 7-28 7-14" data-line="back" />
      <path d="M20 84q15-10 30 0 15-10 30 0" data-line="" />
    </>
  ),
  waterside: (
    <>
      <path d="M50 17 72 50H60L50 34 40 50H28Z" />
      <path
        d="M16 60q8.500-8 17 0t17 0 17 0 17 0M22 71q7-7 14 0t14 0 14 0 14 0M33 82q8.500-7 17 0t17 0"
        data-line=""
      />
    </>
  ),
  trailhead: (
    <>
      <path d="M16 68 40 30 52 48 60 38 84 68Z" />
      <path d="m40 30 8 13-8 4-7-5Z" data-back="" />
      <path d="M58 90q-22-7-6-13t-4-9" data-line="dash" />
    </>
  ),
  star: (
    <path d="m50 16 10.500 21.500 23.500 3.400-17 16.600 4 23.500L50 70 29 81l4-23.500-17-16.600 23.500-3.400Z" />
  ),
  heart: (
    <path d="M50 82C24 64 16 50 16 38c0-11 8-18 17-18 7 0 13 4 17 11 4-7 10-11 17-11 9 0 17 7 17 18 0 12-8 26-34 44Z" />
  ),
  fish: (
    <>
      <path d="M14 48c10-16 26-22 42-16 7 3 12 8 16 13l14-11v30L72 53c-4 6-9 10-16 13-16 6-32-2-42-18Z" />
      <circle cx="32" cy="45" r="4" data-back="" />
      <path d="M22 82q8.500-7 17 0t17 0 17 0" data-line="" />
    </>
  ),
  flag: (
    <>
      <path d="M30 16v68M22 84h16" data-line="thick" />
      <path d="M34 20c14-6 24 8 44 0l-8 16 8 16c-20 8-30-6-44 0Z" />
    </>
  ),
};
export function Patch({ badge, size }) {
  const { art: picture, shape, back, front } = badge;
  return (
    <svg
      className="patch"
      viewBox="0 0 100 100"
      width={size}
      height={size}
      style={{ "--patch": back, "--thread": front }}
      aria-hidden="true"
    >
      <path className="patch-cloth" d={shapes[shape]} />
      <path
        className="patch-stitch"
        d={shapes[shape]}
        transform="translate(6 6) scale(.88)"
      />
      <g className="patch-art" transform="translate(9 9) scale(.82)">
        {art[picture] || art.star}
      </g>
    </svg>
  );
}

// Patches pinned to the corner of a camp photo.
export function CardBadges({ list = [] }) {
  if (!list.length) return null;
  const rest = list.length - 2;
  return (
    <span className="card-badges">
      <span className="sr-only">
        Badges: {list.map((b) => b.name).join(", ")}
      </span>
      {list.slice(0, 2).map((b) => (
        <span key={b.slug} title={b.name}>
          <Patch badge={b} />
        </span>
      ))}
      {rest > 0 && <b aria-hidden="true">+{rest}</b>}
      {list.length > 1 && (
        <b aria-hidden="true" className="narrow">
          +{list.length - 1}
        </b>
      )}
    </span>
  );
}

export function CampBadges({ list = [] }) {
  if (!list.length) return null;
  return (
    <section className="camp-badges" aria-labelledby="badges-title">
      <h2 id="badges-title">Badges earned</h2>
      <ul data-count={list.length}>
        {list.map((b) => (
          <li key={b.slug}>
            <Patch badge={b} />
            <div>
              <b>{b.name}</b>
              <p>{b.note || b.about}</p>
              {b.awarded_at && (
                <small>
                  Awarded{" "}
                  {new Date(b.awarded_at).toLocaleDateString("en-GB", {
                    month: "long",
                    year: "numeric",
                    timeZone: "Africa/Nairobi",
                  })}
                </small>
              )}
            </div>
          </li>
        ))}
      </ul>
      <p className="badge-source">Chosen by the Campsites in Kenya team.</p>
    </section>
  );
}
