import { createFileRoute, redirect } from "@tanstack/react-router";
import { z } from "zod";

/**
 * Booking now lives as a tab inside the client dashboard.
 * This route only forwards older booking links to the dashboard.
 */
export const Route = createFileRoute("/book")({
  head: () => ({
    meta: [
      { title: "Book a meeting | Buzmark Consultants" },
      {
        name: "description",
        content: "Book a consultation with Buzmark Consultants from your client dashboard.",
      },
      { property: "og:title", content: "Book a meeting | Buzmark Consultants" },
      { property: "og:description", content: "Arrange your next Buzmark consultation." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  validateSearch: z.object({ service: z.string().optional() }),
  beforeLoad: ({ search }) => {
    throw redirect({
      to: "/dashboard",
      search: { tab: "book", service: search.service },
    });
  },
  component: () => null,
});
