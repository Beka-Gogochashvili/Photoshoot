/** Today (YYYY-MM-DD) and the current hour in Tbilisi, whatever the device's or server's time zone. */
export function tbilisiNow() {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tbilisi", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" })
      .formatToParts(new Date())
      .map((x) => [x.type, x.value]),
  );
  return { today: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) };
}
