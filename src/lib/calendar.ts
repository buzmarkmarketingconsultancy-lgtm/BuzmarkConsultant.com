import { COMPANY_NAME } from "@/lib/brand";

export function parseBookingDateTime(date: string, time: string) {
  const [clock, period] = time.trim().split(/\s+/);
  const [rawHour = "9", minute = "0"] = clock?.split(":") ?? [];
  let hour = Number(rawHour);
  if (period?.toUpperCase() === "PM" && hour !== 12) hour += 12;
  if (period?.toUpperCase() === "AM" && hour === 12) hour = 0;
  const start = new Date(`${date}T00:00:00`);
  start.setHours(hour, Number(minute) || 0, 0, 0);
  const end = new Date(start);
  end.setHours(end.getHours() + 1);
  return { start, end };
}

function googleDate(date: Date) {
  return date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
}

export function googleCalendarUrl({
  title,
  date,
  time,
  description,
}: {
  title: string;
  date: string;
  time: string;
  description?: string;
}) {
  const { start, end } = parseBookingDateTime(date, time);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates: `${googleDate(start)}/${googleDate(end)}`,
  });
  if (description) params.set("details", description);
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function downloadIcs({
  title,
  date,
  time,
  description,
}: {
  title: string;
  date: string;
  time: string;
  description?: string;
}) {
  const { start, end } = parseBookingDateTime(date, time);
  const escape = (value: string) =>
    value.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
  const stamp = new Date()
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
  const uid = `buzmark-${stamp}-${date}-${time.replace(/\W/g, "")}@buzmarkconsultants.com`;
  const content = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${COMPANY_NAME}//Bookings//EN`,
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${googleDate(start)}`,
    `DTEND:${googleDate(end)}`,
    `SUMMARY:${escape(title)}`,
    `DESCRIPTION:${escape(description ?? `${COMPANY_NAME} booking`)}`,
    "BEGIN:VALARM",
    "TRIGGER:-P1D",
    "ACTION:DISPLAY",
    "DESCRIPTION:Booking tomorrow",
    "END:VALARM",
    "BEGIN:VALARM",
    "TRIGGER:-PT1H",
    "ACTION:DISPLAY",
    "DESCRIPTION:Booking starts soon",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([content], { type: "text/calendar;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `buzmark-booking-${date}.ics`;
  link.click();
  URL.revokeObjectURL(url);
}
