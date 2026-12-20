export function hasMapLocation({ lat, lng }) {
  return (
    [lat, lng].every(
      (value) =>
        (typeof value === "number" ||
          (typeof value === "string" && value.trim())) &&
        Number.isFinite(Number(value)),
    ) &&
    Math.abs(Number(lat)) <= 85.0511 &&
    Math.abs(Number(lng)) <= 180
  );
}
