import { useMemo, useState } from "react";
import { CalendarDays, CalendarPlus, ChevronLeft, ChevronRight, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { labelize } from "@/lib/brand";
import { useTranslations, useSettings } from "@/hooks/use-settings";

export type CalendarBooking = {
  id: string;
  booking_date: string;
  booking_time: string;
  service_category: string;
  staff_preference: string;
  status: string;
};

export type CalendarEvent = {
  id: string;
  event_date: string;
  event_time: string;
  title: string;
};

const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function ymd(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;
}

/** Month grid highlighting the days the agency is booked. */
export function BookingCalendar({
  bookings,
  bookedDates = [],
  events = [],
  onAddBookedDate,
  onRemoveBookedDate,
  onAddCalendarEvent,
  onRemoveCalendarEvent,
  onRescheduleBooking,
  isSavingBookedDate = false,
  isSavingCalendarEvent = false,
  isSavingBooking = false,
}: {
  bookings: CalendarBooking[];
  bookedDates?: string[];
  events?: CalendarEvent[];
  onAddBookedDate?: (date: string) => void;
  onRemoveBookedDate?: (date: string) => void;
  onAddCalendarEvent?: (date: string, title: string, time: string) => void;
  onRemoveCalendarEvent?: (id: string) => void;
  onRescheduleBooking?: (id: string, date: string, time: string) => void;
  isSavingBookedDate?: boolean;
  isSavingCalendarEvent?: boolean;
  isSavingBooking?: boolean;
}) {
  const t = useTranslations();
  const { data: settings } = useSettings();
  const locale =
    settings?.language === "fr"
      ? "fr-FR"
      : settings?.language === "ar"
        ? "ar"
        : settings?.language === "sw"
          ? "sw-KE"
          : "en-KE";
  const [view, setView] = useState<"month" | "week">("month");
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selected, setSelected] = useState<string | null>(null);
  const [eventTitle, setEventTitle] = useState("");
  const [eventTime, setEventTime] = useState("");
  const [reschedule, setReschedule] = useState<{
    id: string;
    date: string;
    time: string;
  } | null>(null);
  const bookedDateSet = useMemo(() => new Set(bookedDates), [bookedDates]);

  const byDay = useMemo(() => {
    const map = new Map<string, CalendarBooking[]>();
    for (const b of bookings) {
      if (!b.booking_date || b.status === "cancelled") continue;
      const key = b.booking_date.slice(0, 10);
      map.set(key, [...(map.get(key) ?? []), b]);
    }
    return map;
  }, [bookings]);

  const eventsByDay = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const event of events) {
      const key = event.event_date.slice(0, 10);
      map.set(key, [...(map.get(key) ?? []), event]);
    }
    return map;
  }, [events]);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const first = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7; // Monday-first
  const cells: (Date | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => new Date(year, month, i + 1)),
  ];
  const today = ymd(new Date());
  const selectedList = selected ? (byDay.get(selected) ?? []) : [];
  const selectedEvents = selected ? (eventsByDay.get(selected) ?? []) : [];
  const selectedIsBooked = selected ? bookedDateSet.has(selected) : false;
  const weekStartDate = (() => {
    const d = new Date(cursor);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    d.setHours(0, 0, 0, 0);
    return d;
  })();
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStartDate);
    d.setDate(d.getDate() + i);
    return d;
  });

  const moveMonth = (offset: number) => setCursor(new Date(year, month + offset, 1));
  const moveWeek = (offset: number) => {
    const d = new Date(cursor);
    d.setDate(d.getDate() + offset * 7);
    setCursor(d);
  };
  const switchView = (next: "month" | "week") => {
    if (next === "week") {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      setCursor(d);
    } else {
      setCursor(new Date(cursor.getFullYear(), cursor.getMonth(), 1));
    }
    setView(next);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <Card className="p-6 shadow-card">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-navy">
            <CalendarDays className="size-5 text-brand" />
            {view === "month"
              ? cursor.toLocaleDateString(locale, { month: "long", year: "numeric" })
              : `${weekStartDate.toLocaleDateString(locale, { day: "numeric", month: "short" })} – ${weekDays[6].toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" })}`}
          </h2>
          <div className="flex items-center gap-2">
            <div className="flex rounded-lg border border-border p-1">
              <Button
                size="sm"
                variant={view === "month" ? "secondary" : "ghost"}
                className="h-7 px-2"
                onClick={() => switchView("month")}
              >
                {t("Month")}
              </Button>
              <Button
                size="sm"
                variant={view === "week" ? "secondary" : "ghost"}
                className="h-7 px-2"
                onClick={() => switchView("week")}
              >
                {t("Week")}
              </Button>
            </div>
            <Button
              size="icon"
              variant="outline"
              aria-label={t(view === "month" ? "Previous month" : "Previous week")}
              onClick={() => (view === "month" ? moveMonth(-1) : moveWeek(-1))}
            >
              <ChevronLeft />
            </Button>
            <Button
              size="icon"
              variant="outline"
              aria-label={t(view === "month" ? "Next month" : "Next week")}
              onClick={() => (view === "month" ? moveMonth(1) : moveWeek(1))}
            >
              <ChevronRight />
            </Button>
          </div>
        </div>

        {view === "month" ? (
          <>
            <div className="mt-5 grid grid-cols-7 gap-1 text-center text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
              {DAY_LABELS.map((d) => (
                <div key={d}>{t(d)}</div>
              ))}
            </div>
            <div className="mt-1 grid grid-cols-7 gap-1">
              {cells.map((date, i) => {
                if (!date) return <div key={`e${i}`} />;
                const key = ymd(date);
                const list = byDay.get(key) ?? [];
                const dayEvents = eventsByDay.get(key) ?? [];
                const isBooked = list.length > 0 || bookedDateSet.has(key);
                const isToday = key === today;
                const isSelected = key === selected;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSelected(key)}
                    className={`flex aspect-square flex-col items-center justify-center rounded-lg border text-sm transition-colors ${
                      isSelected
                        ? "border-brand bg-brand text-brand-foreground"
                        : isBooked
                          ? "border-brand/40 bg-brand/10 text-navy hover:border-brand"
                          : dayEvents.length
                            ? "border-violet-400/50 bg-violet-500/10 text-violet-900 hover:border-violet-500"
                            : "border-border text-muted-foreground hover:border-brand/40"
                    } ${isToday && !isSelected ? "ring-1 ring-navy/40" : ""}`}
                  >
                    <span className="font-semibold">{date.getDate()}</span>
                    {list.length > 0 ? (
                      <span className="text-[10px] font-bold">
                        {list.length} {t("booked")}
                      </span>
                    ) : bookedDateSet.has(key) ? (
                      <span className="text-[10px] font-bold">{t("Unavailable")}</span>
                    ) : null}
                    {dayEvents.length > 0 && (
                      <span className="text-[10px] font-bold">
                        {dayEvents.length} {t("events")}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-7">
            {weekDays.map((date) => {
              const key = ymd(date);
              const list = byDay.get(key) ?? [];
              const dayEvents = eventsByDay.get(key) ?? [];
              const isBooked = list.length > 0 || bookedDateSet.has(key);
              const isToday = key === today;
              const isSelected = key === selected;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelected(key)}
                  className={`min-h-28 rounded-lg border p-2 text-left transition-colors sm:min-h-40 ${
                    isSelected
                      ? "border-brand bg-brand text-brand-foreground"
                      : isBooked
                        ? "border-brand/40 bg-brand/10 text-navy hover:border-brand"
                        : dayEvents.length
                          ? "border-violet-400/50 bg-violet-500/10 text-violet-900 hover:border-violet-500"
                          : "border-border text-muted-foreground hover:border-brand/40"
                  } ${isToday && !isSelected ? "ring-1 ring-navy/40" : ""}`}
                >
                  <span className="block text-xs font-bold uppercase">
                    {date.toLocaleDateString(locale, { weekday: "short" })}
                  </span>
                  <span className="mt-1 block font-display text-xl font-black">
                    {date.getDate()}
                  </span>
                  {list.length > 0 ? (
                    <span className="mt-2 block text-[10px] font-bold">
                      {list.length} {t("booked")}
                    </span>
                  ) : bookedDateSet.has(key) ? (
                    <span className="mt-2 block text-[10px] font-bold">{t("Unavailable")}</span>
                  ) : null}
                  {dayEvents.length > 0 && (
                    <span className="mt-1 block text-[10px] font-bold">
                      {dayEvents.length} {t("events")}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
        <p className="mt-4 text-xs text-muted-foreground">
          {t("Highlighted dates have meetings or have been marked unavailable by the agency.")}
        </p>
      </Card>

      <Card className="h-fit p-6 shadow-card">
        <h3 className="font-display text-base font-bold text-navy">
          {selected
            ? new Date(`${selected}T00:00:00`).toLocaleDateString(locale, {
                weekday: "long",
                day: "2-digit",
                month: "short",
                year: "numeric",
              })
            : t("Pick a day")}
        </h3>
        <div className="mt-4 space-y-3">
          {!selected && (
            <p className="text-sm text-muted-foreground">
              {t("Select a date to see who we are meeting.")}
            </p>
          )}
          {selected && !selectedList.length && !selectedEvents.length && (
            <p className="text-sm text-muted-foreground">
              {selectedIsBooked
                ? t("The agency is unavailable on this date.")
                : t("No bookings — this day is free.")}
            </p>
          )}
          {selected && selectedList.length > 0 && selectedIsBooked && (
            <p className="text-sm text-muted-foreground">
              {t("The agency is unavailable on this date.")}
            </p>
          )}
          {selectedList.map((b) => (
            <div key={b.id} className="rounded-lg border border-border p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-navy">{b.booking_time}</p>
                <Badge variant="outline" className="rounded-full text-[10px]">
                  {t(labelize(b.status))}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                {b.service_category} · {b.staff_preference}
              </p>
              {onRescheduleBooking &&
                b.status !== "cancelled" &&
                (reschedule?.id === b.id ? (
                  <form
                    className="mt-3 grid gap-2 border-t border-border pt-3"
                    onSubmit={(event) => {
                      event.preventDefault();
                      if (!reschedule.date || !reschedule.time) return;
                      onRescheduleBooking(reschedule.id, reschedule.date, reschedule.time);
                      setReschedule(null);
                    }}
                  >
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <Label htmlFor={`reschedule-date-${b.id}`}>{t("New date")}</Label>
                        <Input
                          id={`reschedule-date-${b.id}`}
                          type="date"
                          min={today}
                          value={reschedule.date}
                          required
                          onChange={(event) =>
                            setReschedule({ ...reschedule, date: event.target.value })
                          }
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor={`reschedule-time-${b.id}`}>{t("New time")}</Label>
                        <Input
                          id={`reschedule-time-${b.id}`}
                          type="time"
                          value={reschedule.time}
                          required
                          onChange={(event) =>
                            setReschedule({ ...reschedule, time: event.target.value })
                          }
                        />
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        type="submit"
                        size="sm"
                        variant="brand"
                        className="flex-1"
                        disabled={isSavingBooking}
                      >
                        {t("Save new date")}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setReschedule(null)}
                      >
                        {t("Cancel")}
                      </Button>
                    </div>
                  </form>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="mt-3 w-full"
                    onClick={() =>
                      setReschedule({
                        id: b.id,
                        date: b.booking_date.slice(0, 10),
                        time: b.booking_time,
                      })
                    }
                  >
                    {t("Edit / move date")}
                  </Button>
                ))}
            </div>
          ))}
          {selectedEvents.map((event) => (
            <div
              key={event.id}
              className="flex items-start justify-between gap-3 rounded-lg border border-violet-400/40 bg-violet-500/5 p-3"
            >
              <div>
                <p className="text-sm font-semibold text-navy">{event.title}</p>
                <p className="text-xs text-muted-foreground">{event.event_time}</p>
              </div>
              {onRemoveCalendarEvent && (
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={t("Remove event")}
                  disabled={isSavingCalendarEvent}
                  onClick={() => onRemoveCalendarEvent(event.id)}
                >
                  <Trash2 className="size-4 text-destructive" />
                </Button>
              )}
            </div>
          ))}
          {selected && onAddCalendarEvent && (
            <form
              className="space-y-3 rounded-lg border border-border p-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (!eventTitle.trim() || !eventTime) return;
                onAddCalendarEvent(selected, eventTitle.trim(), eventTime);
                setEventTitle("");
                setEventTime("");
              }}
            >
              <p className="text-sm font-semibold text-navy">{t("Add event")}</p>
              <div className="space-y-1.5">
                <Label htmlFor="calendar-event-title">{t("Event title")}</Label>
                <Input
                  id="calendar-event-title"
                  value={eventTitle}
                  maxLength={120}
                  required
                  onChange={(e) => setEventTitle(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="calendar-event-time">{t("Time")}</Label>
                <Input
                  id="calendar-event-time"
                  type="time"
                  value={eventTime}
                  required
                  onChange={(e) => setEventTime(e.target.value)}
                />
              </div>
              <Button
                type="submit"
                variant="brand"
                className="w-full"
                disabled={!eventTitle.trim() || !eventTime || isSavingCalendarEvent}
              >
                <CalendarPlus />
                {t("Add event")}
              </Button>
              <p className="text-xs text-muted-foreground">
                {t("Events are visible only to admins and do not block bookings.")}
              </p>
            </form>
          )}
          {selected && onAddBookedDate && !selectedIsBooked && (
            <Button
              variant="brand"
              className="w-full"
              disabled={isSavingBookedDate}
              onClick={() => onAddBookedDate(selected)}
            >
              <CalendarPlus />
              {t("Mark date as booked")}
            </Button>
          )}
          {selected && onRemoveBookedDate && selectedIsBooked && (
            <Button
              variant="outline"
              className="w-full"
              disabled={isSavingBookedDate}
              onClick={() => onRemoveBookedDate(selected)}
            >
              <Trash2 />
              {t("Remove booked date")}
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}
