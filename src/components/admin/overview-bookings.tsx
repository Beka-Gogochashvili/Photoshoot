import { BookingTable } from "@/components/admin/booking-table";
import { Empty } from "@/components/admin/ui";
import { overviewCopy } from "@/i18n/admin/overview";
import { getI18n } from "@/lib/locale";
import { listBookings } from "@/modules/admin/business";

/** The five newest bookings. */
export async function RecentBookings() {
  const [{ locale }, found] = await Promise.all([getI18n(), listBookings({ limit: 5 })]);
  const text = overviewCopy[locale];
  if (!found?.rows.length) return <Empty icon="bookings" title={text.noBookings}><p>{text.noBookingsHint}</p></Empty>;
  return <BookingTable rows={found.rows} label={text.recentBookings} locale={locale} />;
}
