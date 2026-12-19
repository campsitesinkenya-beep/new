export function slugify(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
export function prepare(rows, existing) {
  const ids = new Set(),
    names = new Set(),
    places = [];
  function remember(r) {
    if (r.google_place_id) ids.add(r.google_place_id);
    names.add(slugify(r.name));
    if (r.lat != null && r.lng != null) places.push(r);
  }
  existing.forEach(remember);
  return rows.map((r) => {
    const name = String(r.name || r.title || "").trim(),
      google_place_id = r.placeId || r.place_id || r.google_place_id || null;
    const lat = r.latitude ?? r.lat ?? r.location?.lat ?? r["location/lat"],
      lng = r.longitude ?? r.lng ?? r.location?.lng ?? r["location/lng"];
    const has = lat != null && lng != null && lat !== "" && lng !== "";
    const row = {
      name,
      slug: slugify(name),
      google_place_id,
      town: r.city || r.town || null,
      address: r.address || null,
      status: "draft",
      source: "import",
      lat: has ? Number(lat) : null,
      lng: has ? Number(lng) : null,
    };
    let reason = "";
    if (!row.slug || name.length < 3 || name.length > 120)
      reason = "Invalid name";
    else if (ids.has(google_place_id) || names.has(row.slug))
      reason = "Duplicate ID or name";
    else if (
      (r.countryCode || r.country_code || "KE") !== "KE" ||
      (has &&
        !(
          row.lat >= -5.5 &&
          row.lat <= 5.8 &&
          row.lng >= 33.5 &&
          row.lng <= 42.5
        ))
    )
      reason = "Check location";
    else if (
      has &&
      places.some((p) => Math.hypot(p.lat - row.lat, p.lng - row.lng) < 0.0005)
    )
      reason = "Nearby match";
    if (!reason) remember(row);
    return { row, reason };
  });
}
