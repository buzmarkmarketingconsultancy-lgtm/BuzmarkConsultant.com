import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import type { LucideIcon } from "lucide-react";
import { useState } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { SiteHeader } from "./SiteHeader";

export type ShellItem = {
  label: string;
  icon: LucideIcon;
  href?: string;
  to?: "/kpi" | "/staff" | "/admin" | "/dashboard";
};

/** Role dashboard frame with its own side menu (CEO = navy, Staff = light). */
export function TeamShell({
  title,
  variant,
  items,
  children,
}: {
  title: string;
  variant: "ceo" | "staff";
  items: ShellItem[];
  children: ReactNode;
}) {
  const dark = variant === "ceo";
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const base = `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
    dark
      ? "text-navy-foreground/80 hover:bg-navy-foreground/10 hover:text-brand"
      : "text-navy hover:bg-brand/10 hover:text-brand"
  }`;

  function renderItems() {
    return items.map((it) =>
      it.to ? (
        <Link key={it.label} to={it.to} className={base} onClick={() => setMobileMenuOpen(false)}>
          <it.icon className="size-4 shrink-0" />
          {it.label}
        </Link>
      ) : (
        <a key={it.label} href={it.href} className={base} onClick={() => setMobileMenuOpen(false)}>
          <it.icon className="size-4 shrink-0" />
          {it.label}
        </a>
      ),
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader mobileMenu={{ open: mobileMenuOpen, onOpenChange: setMobileMenuOpen }} />
      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent
          side="left"
          className={`w-64 max-w-[85vw] ${
            dark
              ? "border-r border-navy-foreground/10 bg-gradient-navy text-navy-foreground"
              : "border-r border-border bg-secondary text-navy"
          }`}
        >
          <SheetHeader className="mb-5 text-left">
            <SheetTitle className={dark ? "text-brand" : "text-navy"}>{title}</SheetTitle>
          </SheetHeader>
          <nav aria-label={`${title} navigation`} className="flex flex-col gap-1">
            {renderItems()}
          </nav>
        </SheetContent>
      </Sheet>
      <div className="flex flex-1 flex-col lg:flex-row">
        <aside
          className={`hidden lg:sticky lg:top-0 lg:block lg:h-screen lg:w-64 lg:shrink-0 ${
            dark ? "bg-gradient-navy" : "border-r border-border bg-secondary"
          }`}
        >
          <p
            className={`px-5 pt-6 text-[11px] font-bold uppercase tracking-[0.2em] ${dark ? "text-brand" : "text-muted-foreground"}`}
          >
            {title}
          </p>
          <nav aria-label={`${title} navigation`} className="flex flex-col gap-1 p-1.5 lg:p-3">
            {renderItems()}
          </nav>
        </aside>
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
