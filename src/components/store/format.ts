const currency = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
  maximumFractionDigits: 0,
});
export function money(value: number) {
  return currency.format(value);
}
// Built from numeric parts: Node and the browser ship different Vietnamese
// date patterns ("03 tháng 10 2026" vs "03 tháng 10, 2026"), and the
// difference broke hydration on every page with a post date.
const calendar = new Intl.DateTimeFormat("en-US", {
  day: "2-digit",
  month: "numeric",
  year: "numeric",
  timeZone: "Asia/Ho_Chi_Minh",
});
export function dateLabel(value: string) {
  const parts = Object.fromEntries(
    calendar
      .formatToParts(new Date(value))
      .map((part) => [part.type, part.value]),
  );
  return `${parts.day} tháng ${parts.month}, ${parts.year}`;
}
