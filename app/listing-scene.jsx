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
          <path d="M745 232 822 150l84 80Z" fill="#fc9615" />
          <path d="M790 232 822 150l31 81Z" fill="#462810" />
          <path
            d="m745 232 77-82 84 80M822 150v-9"
            fill="none"
            stroke="#18442e"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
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
          <path
            className="lw-flame"
            d="M648 226c-26-14-14-38 0-56 2 14 8 16 12 6 14 18 14 40-12 50Z"
            fill="#f4622a"
          />
          <path
            className="lw-flame"
            d="M649 226c-13-8-8-20 1-30 8 12 12 24-1 30Z"
            fill="#ffca53"
          />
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
