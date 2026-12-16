import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, CalendarDays, MapPin, Sparkles } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { fetchEvents, formatEventDate } from "@/lib/media";
import { AnimatedHeroBackdrop } from "@/components/site/AnimatedHeroBackdrop";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

function DateBlock({ iso, className }: { iso: string; className?: string }) {
  const d = new Date(iso);
  return (
    <div
      className={cn(
        "flex w-16 shrink-0 flex-col items-center rounded-2xl bg-gradient-brand py-2 text-brand-foreground shadow-brand",
        className,
      )}
    >
      <span className="font-display text-2xl font-black leading-none">{d.getDate()}</span>
      <span className="mt-1 text-[10px] font-bold uppercase tracking-[0.2em]">
        {d.toLocaleDateString("en-KE", { month: "short" })}
      </span>
      <span className="text-[10px] font-semibold opacity-80">
        {d.toLocaleDateString("en-KE", { weekday: "short" })}
      </span>
    </div>
  );
}

export function UpcomingEvents({ compact = false }: { compact?: boolean }) {
  const eventsQ = useQuery({ queryKey: ["events", "published"], queryFn: () => fetchEvents(true) });
  const now = Date.now();
  const events = (eventsQ.data ?? []).filter(
    (e) => new Date(e.ends_at ?? e.starts_at).getTime() >= now - 6 * 3600 * 1000,
  );
  const list = events.slice(0, compact ? 3 : 9);
  const [featured, ...rest] = list;

  return (
    <section className="relative isolate overflow-hidden">
      <AnimatedHeroBackdrop />
      <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-brand">
              <Sparkles className="size-4" /> Upcoming events
            </p>
            <h2 className="mt-3 font-display text-3xl font-black text-navy-foreground sm:text-5xl">
              Workshops, launches <span className="text-gradient-brand">&amp; masterclasses</span>
            </h2>
            <p className="mt-2 text-navy-foreground/75">
              Join the Buzmark Consultants calendar training sessions, brand clinics and client
              experiences happening in Ruiru, Nairobi and online.
            </p>
          </div>
          {featured && (
            <p className="rounded-full border border-navy-foreground/20 bg-navy-foreground/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.2em] text-navy-foreground backdrop-blur">
              {events.length} event{events.length === 1 ? "" : "s"} lined up
            </p>
          )}
        </div>

        <div className="mt-12">
          {eventsQ.isLoading && (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-44 rounded-2xl bg-navy-foreground/10" />
              ))}
            </div>
          )}

          {!eventsQ.isLoading && events.length === 0 && (
            <div className="rounded-3xl border border-dashed border-navy-foreground/25 bg-navy-foreground/5 p-10 text-center text-sm text-navy-foreground/70 backdrop-blur">
              No events scheduled right now check back soon or{" "}
              <Link to="/contact" className="font-semibold text-brand underline underline-offset-4">
                book a meeting
              </Link>{" "}
              with our team.
            </div>
          )}

          {!eventsQ.isLoading && featured && (
            <div className="space-y-4">
              {/* Featured spotlight */}
              <article className="group relative mx-auto w-full max-w-md overflow-hidden rounded-3xl border border-navy-foreground/15 bg-navy-deep/60 shadow-navy backdrop-blur-md transition-transform duration-500 motion-safe:hover:-translate-y-1">
                <div className="relative aspect-[4/3] overflow-hidden">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-12 -top-12 z-10 size-48 rounded-full border border-navy-foreground/25 bg-brand/10 shadow-[inset_0_0_40px_color-mix(in_oklab,var(--brand)_20%,transparent)] motion-safe:animate-float-slow"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-8 top-12 z-10 size-28 rounded-full bg-brand/25 blur-2xl motion-safe:animate-float-slow"
                  />
                  {featured.image_url ? (
                    <img
                      src={featured.image_url}
                      alt={featured.title}
                      loading="lazy"
                      className="absolute inset-0 size-full object-cover motion-safe:animate-ken-burns"
                    />
                  ) : (
                    <div className="absolute inset-0 bg-gradient-brand opacity-80" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-navy-deep/85 via-navy-deep/10 to-transparent" />
                  <Badge className="absolute left-4 top-4 z-20 rounded-full bg-brand text-brand-foreground shadow-brand">
                    Next up
                  </Badge>
                  <DateBlock iso={featured.starts_at} className="absolute bottom-4 left-4 z-20" />
                  <ArrowUpRight className="absolute right-5 top-5 z-20 size-5 text-navy-foreground/75 transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1" />
                </div>
                <div className="relative p-5 sm:p-6">
                  {featured.category && (
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand">
                      {featured.category}
                    </p>
                  )}
                  <h3 className="mt-1 font-display text-2xl font-black text-navy-foreground">
                    {featured.title}
                  </h3>
                  <p className="mt-3 flex items-center gap-2 text-xs text-navy-foreground/70">
                    <CalendarDays className="size-4 shrink-0 text-brand" />
                    {formatEventDate(featured.starts_at)}
                  </p>
                  {featured.location && (
                    <p className="mt-1 flex items-center gap-2 text-xs text-navy-foreground/70">
                      <MapPin className="size-4 shrink-0 text-brand" /> {featured.location}
                    </p>
                  )}
                  {featured.description && (
                    <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-navy-foreground/75">
                      {featured.description}
                    </p>
                  )}
                </div>
              </article>

              {rest.length > 0 && (
                <div className="mx-auto max-w-3xl pt-4">
                  <div className="mb-3 flex items-center justify-between px-1">
                    <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-navy-foreground/70">
                      Also on the calendar
                    </h3>
                    <span className="text-xs text-navy-foreground/55">
                      {rest.length} more event{rest.length === 1 ? "" : "s"}
                    </span>
                  </div>
                  <div className="space-y-3">
                    {rest.map((e) => (
                      <article
                        key={e.id}
                        className="group rounded-2xl border border-navy-foreground/12 bg-navy-foreground/[0.05] p-4 backdrop-blur-md transition-all duration-300 hover:border-brand/40 hover:bg-navy-foreground/[0.08] motion-safe:hover:-translate-y-0.5 sm:p-5"
                      >
                        <div className="grid grid-cols-[3.5rem_minmax(0,1fr)] items-start gap-4 sm:grid-cols-[3.5rem_minmax(0,1fr)_8rem] sm:items-center">
                          <DateBlock iso={e.starts_at} className="w-14 shadow-none" />
                          <div className="min-w-0">
                            {e.category && (
                              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand">
                                {e.category}
                              </p>
                            )}
                            <h3 className="mt-1 font-display text-lg font-bold leading-snug text-navy-foreground">
                              {e.title}
                            </h3>
                            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5">
                              <p className="flex items-center gap-1.5 text-xs text-navy-foreground/65">
                                <CalendarDays className="size-3.5 shrink-0 text-brand" />
                                {formatEventDate(e.starts_at)}
                              </p>
                              {e.location && (
                                <p className="flex items-center gap-1.5 text-xs text-navy-foreground/65">
                                  <MapPin className="size-3.5 shrink-0 text-brand" />
                                  {e.location}
                                </p>
                              )}
                            </div>
                            {e.description && (
                              <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-navy-foreground/65">
                                {e.description}
                              </p>
                            )}
                          </div>
                          <div className="relative hidden h-24 overflow-hidden rounded-xl bg-gradient-brand sm:block">
                            {e.image_url && (
                              <img
                                src={e.image_url}
                                alt=""
                                loading="lazy"
                                className="size-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-105"
                              />
                            )}
                            <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-transparent to-navy-deep/35" />
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
