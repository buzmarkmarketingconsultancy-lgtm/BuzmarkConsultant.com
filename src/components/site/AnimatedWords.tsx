import { cn } from "@/lib/utils";

type WordSegment = {
  text: string;
  accent?: boolean;
};

export function AnimatedWords({
  segments,
  className,
}: {
  segments: WordSegment[];
  className?: string;
}) {
  const label = segments.map((segment) => segment.text).join(" ");
  const words = segments.flatMap((segment) =>
    segment.text
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((word) => ({ word, accent: segment.accent })),
  );

  return (
    <span className={cn("word-reveal", className)} aria-label={label}>
      {words.map(({ word, accent }, index) => (
        <span
          aria-hidden="true"
          className={cn("word-reveal-item", accent && "text-gradient-brand")}
          key={`${word}-${index}`}
        >
          {word}
        </span>
      ))}
    </span>
  );
}
