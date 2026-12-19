export function planDates(start, end) {
  if (end && !start) throw Error("Choose a start date first.");
  if (end && end <= start)
    throw Error("Choose a return date after the start date.");
  return { start_date: start || null, end_date: end || null };
}
export function itinerary(stops) {
  let total = 0;
  return [...stops]
    .sort((a, b) => a.sort - b.sort || a.created_at.localeCompare(b.created_at))
    .map((s) => {
      const day = total + 1;
      total += s.nights || 1;
      return { ...s, day, total };
    });
}
export function isHistory(booking, date) {
  return (
    ["cancelled", "completed", "declined"].includes(booking.status) ||
    booking.check_out <= date
  );
}
