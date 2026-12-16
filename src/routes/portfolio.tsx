import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery, useQuery } from "@tanstack/react-query";
import { Download, FileText, ImageIcon } from "lucide-react";
import { fetchPortfolioMedia, type MediaRow } from "@/lib/media";
import { listProjects } from "@/lib/data.functions";
import { SiteLayout, PageHero } from "@/components/site/SiteLayout";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

const projectsQuery = queryOptions({ queryKey: ["projects"], queryFn: () => listProjects() });

export const Route = createFileRoute("/portfolio")({
  head: () => ({
    meta: [
      { title: "Portfolio & Case Studies | Buzmark Consultants" },
      {
        name: "description",
        content:
          "Branding, campaign, web and content case studies from Buzmark — the problem, our solution and the measurable results.",
      },
      { property: "og:title", content: "Buzmark Portfolio & Case Studies" },
      { property: "og:description", content: "Selected work with measurable outcomes." },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(projectsQuery),
  component: Portfolio,
  errorComponent: ({ error }) => (
    <SiteLayout>
      <p className="p-24 text-center" role="alert">
        {(error as Error).message}
      </p>
    </SiteLayout>
  ),
  notFoundComponent: () => (
    <SiteLayout>
      <p className="p-24 text-center">No projects yet.</p>
    </SiteLayout>
  ),
});

function Portfolio() {
  const { data: projects } = useSuspenseQuery(projectsQuery);

  return (
    <SiteLayout>
      <PageHero
        eyebrow="Portfolio"
        title="Work that moved the numbers"
        description="Case studies across branding, campaigns, websites and content production."
        animateTitle
      />
      <MediaGallery />
      <section className="mx-auto max-w-7xl space-y-6 px-4 py-20 sm:px-6">
        {projects.map((project) => (
          <Card key={project.id} className="grid gap-6 p-6 shadow-card lg:grid-cols-[1fr_2fr]">
            <div>
              <Badge className="rounded-full bg-brand/12 text-brand">{project.category}</Badge>
              <h2 className="mt-3 text-2xl font-bold text-navy">{project.title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {project.client} · {project.industry}
              </p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {project.tech.map((t) => (
                  <span
                    key={t}
                    className="rounded-full border border-border px-2.5 py-0.5 text-[11px] text-muted-foreground"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                  Problem
                </h3>
                <p className="mt-1.5 text-sm text-foreground">{project.problem}</p>
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                  Solution
                </h3>
                <p className="mt-1.5 text-sm text-foreground">{project.solution}</p>
              </div>
              <div className="rounded-lg bg-brand/8 p-3">
                <h3 className="text-xs font-bold uppercase tracking-widest text-brand">Results</h3>
                <p className="mt-1.5 text-sm font-semibold text-navy">{project.results}</p>
              </div>
            </div>
          </Card>
        ))}
      </section>
    </SiteLayout>
  );
}

function MediaGallery() {
  const mediaQ = useQuery({ queryKey: ["portfolio-media"], queryFn: fetchPortfolioMedia });
  const media = mediaQ.data ?? [];

  return (
    <section id="portfolio-media" className="border-y border-border bg-secondary/40">
      <div className="mx-auto max-w-7xl space-y-8 px-4 py-20 sm:px-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-brand">Featured work</p>
          <h2 className="mt-2 font-display text-3xl font-black text-navy">Portfolio gallery</h2>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            A growing gallery of photos, videos and project documents from the Buzmark team.
          </p>
        </div>

        {mediaQ.isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-64 rounded-2xl" />
            ))}
          </div>
        ) : mediaQ.isError ? (
          <Card className="p-8 text-sm text-destructive" role="alert">
            Portfolio media could not be loaded: {mediaQ.error.message}
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {media.map((item) => (
              <MediaCard key={item.id} media={item} />
            ))}
            {Array.from({ length: Math.max(0, 3 - media.length) }, (_, index) => (
              <Card
                key={`future-slot-${index}`}
                className="flex min-h-72 flex-col items-center justify-center gap-3 border-dashed bg-background/60 p-8 text-center shadow-none"
              >
                <ImageIcon className="size-8 text-brand/70" aria-hidden />
                <div>
                  <p className="font-semibold text-navy">Portfolio Gallery</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    New uploads will appear in this gallery.
                  </p>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function MediaCard({ media }: { media: MediaRow }) {
  return (
    <Card className="overflow-hidden p-0 shadow-card">
      {media.media_type === "video" ? (
        <video
          src={media.url}
          controls
          preload="metadata"
          className="h-48 w-full bg-navy object-cover"
        />
      ) : media.media_type === "image" ? (
        <img
          src={media.url}
          alt={media.title}
          loading="lazy"
          className="h-48 w-full object-cover"
        />
      ) : (
        <div className="flex h-48 w-full items-center justify-center bg-navy/5">
          <FileText className="size-12 text-brand" aria-hidden />
        </div>
      )}
      <div className="space-y-1 p-4">
        {media.category && (
          <Badge className="rounded-full bg-brand/12 text-brand">{media.category}</Badge>
        )}
        <h4 className="font-display text-base font-bold text-navy">{media.title}</h4>
        {media.description && (
          <p className="line-clamp-2 text-sm text-muted-foreground">{media.description}</p>
        )}
        {media.media_type !== "image" && media.media_type !== "video" && (
          <a
            href={media.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 pt-1 text-sm font-semibold text-brand hover:underline"
          >
            <Download className="size-4" /> Open document
          </a>
        )}
      </div>
    </Card>
  );
}
