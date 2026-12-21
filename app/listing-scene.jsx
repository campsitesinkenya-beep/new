// The camp that comes together as a host completes each part of the form.
export default function ListingScene({ percent, done }) {
  const on = (i) => (done[i] ? "is-on" : undefined);
  return (
    <svg
      className="lw-scene"
      viewBox="0 0 1200 260"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      style={{ "--sun": percent / 100 }}
    >
      <circle className="lw-sun" cx="596" cy="236" r="46" />
      <path
        d="M0 206 150 172l90 16 130-44 90 20 110-52 60-14 40 8 80 46 120-26 110 40 120-20 100 24v90H0Z"
        fill="#c3d2ba"
      />
      <path d="M0 226q160-44 330-18t310-8 270 6 290-12v66H0Z" fill="#93b193" />
      <path d="M0 240q300-30 620-12t580-10v42H0Z" fill="#18442e" />
      <g transform="translate(790 24) scale(8.800)" fill="#18442e">
        <path d="M6 21Q10 18 8 13L3 9 9 12 9 8 11 13 17 7 12 14Q10 20 14 21ZM1 10Q0 8 3 8Q3 6 7 7Q7 5 11 6Q13 3 17 5Q21 4 21 6Q24 6 23 8L15 8 10 9Z" />
      </g>
      <g className={on(0)} data-piece>
        <g transform="translate(-115 0)">
          <path
            d="m822 146-8-14M822 146l8-14"
            stroke="#18442e"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <path d="M822 140 738 232h34q30-28 50-70Z" fill="#fc9615" />
          <path d="m822 140 84 92h-34q-30-28-50-70Z" fill="#e2740c" />
          <path d="M822 162q-20 42-50 70h100q-30-28-50-70Z" fill="#462810" />
        </g>
      </g>
      <g className={on(1)} data-piece>
        <g transform="translate(62 0)">
          <path
            d="M318 236v-92"
            stroke="#6b431f"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <path
            d="M276 146h78l16 14-16 14h-78Z"
            fill="#fff6e0"
            stroke="#6b431f"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path
            d="M362 184h-66l-14 12 14 12h66Z"
            fill="#ffca53"
            stroke="#6b431f"
            strokeWidth="4"
            strokeLinejoin="round"
          />
        </g>
      </g>
      <g className={on(2)} data-piece>
        <g transform="translate(-75 0)">
          <g transform="translate(563 88) scale(2.700)">
            <path
              className="lw-flame"
              d="M32 55c-6 0-9.600-3.800-9.600-8.500 0-4.900 3.600-6.900 4.700-11.700 1.700 1.100 2.500 2.700 2.600 4.400 2-2.400 2.700-5.600 1.900-9.200 5.500 3.200 10 9.300 10 15.700C41.600 51.300 38 55 32 55Z"
              fill="#f4622a"
            />
            <path
              className="lw-flame"
              d="M32 55c-3 0-4.900-1.800-4.900-4.400 0-3 2.900-4.300 4.200-8 3 2.200 5.600 5.100 5.600 8.200C36.900 53.300 35 55 32 55Z"
              fill="#ffca53"
            />
          </g>
          <path
            d="m622 236 54-14M624 222l52 14"
            stroke="#6b431f"
            strokeWidth="8"
            strokeLinecap="round"
          />
        </g>
      </g>
      <g className={on(3)} data-piece>
        <g transform="translate(-115 0)">
          <path
            d="M822 141q70 42 158-20"
            fill="none"
            stroke="#18442e"
            strokeWidth="2.500"
          />
          {[
            [845, 153],
            [872, 161],
            [900, 162],
            [928, 155],
            [954, 142],
          ].map(([x, y]) => (
            <g key={x}>
              <circle cx={x} cy={y + 6} r="13" fill="#ffca53" opacity=".35" />
              <circle cx={x} cy={y + 6} r="5.500" fill="#ffca53" />
            </g>
          ))}
        </g>
      </g>
      <g
        className={on(4)}
        data-piece
        fill="none"
        stroke="#18442e"
        strokeWidth="3"
        strokeLinecap="round"
      >
        <path d="M470 70q8-9 14 0 7-9 15 0M520 46q8-9 14 0 7-9 15 0M560 78q6-7 11 0 6-7 12 0" />
      </g>
    </svg>
  );
}
