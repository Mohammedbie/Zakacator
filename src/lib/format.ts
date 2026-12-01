export function formatEgpMinor(minorUnits: string): string {
  const minor = BigInt(minorUnits);
  const whole = minor / 100n;
  const fraction = (minor % 100n).toString().padStart(2, "0");
  const localizedFraction = new Intl.NumberFormat("ar-EG", {
    useGrouping: false,
    minimumIntegerDigits: 2,
  }).format(Number(fraction));
  const parts = new Intl.NumberFormat("ar-EG", {
    style: "currency",
    currency: "EGP",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).formatToParts(whole);

  return parts.map((part) => part.type === "fraction" ? localizedFraction : part.value).join("");
}
