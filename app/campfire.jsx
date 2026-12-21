// The fire from the logo, with logs and sparks in the site colours.
export default function Campfire({ size = 64 }) {
  return (
    <img
      className="campfire"
      src="/SVG/fire.svg"
      alt=""
      width={size}
      height={size}
    />
  );
}
