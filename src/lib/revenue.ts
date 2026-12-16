type RevenueBooking = { id: string; amount: number; status: string };
type RevenueOrder = { id: string; booking_id: string | null };
type RevenuePayment = { order_id: string; amount: number; status: string };

const COLLECTED_BOOKING_STATUSES = new Set(["sold", "completed", "closed"]);

export function isBookingRevenueCollected(status: string) {
  return COLLECTED_BOOKING_STATUSES.has(status);
}

export function calculateCollectedRevenue(
  bookings: readonly RevenueBooking[],
  orders: readonly RevenueOrder[],
  payments: readonly RevenuePayment[],
) {
  const completedBookings = bookings.filter((booking) => isBookingRevenueCollected(booking.status));
  const completedBookingIds = new Set(completedBookings.map((booking) => booking.id));
  const completedBookingOrderIds = new Set(
    orders
      .filter((order) => order.booking_id && completedBookingIds.has(order.booking_id))
      .map((order) => order.id),
  );
  const confirmedPayments = payments
    .filter(
      (payment) =>
        payment.status === "confirmed" && !completedBookingOrderIds.has(payment.order_id),
    )
    .reduce((total, payment) => total + Number(payment.amount), 0);

  return (
    confirmedPayments +
    completedBookings.reduce((total, booking) => total + Number(booking.amount), 0)
  );
}
