import { Link, useRouterState } from "@tanstack/react-router";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { Logo } from "./Logo";
import { Button } from "@/components/ui/button";
import { NAV_LINKS } from "@/lib/brand";
import { cn } from "@/lib/utils";
import { useSession } from "@/hooks/use-auth";
import { useIdleLogout } from "@/hooks/use-idle-logout";
import { AccountMenu } from "./AccountMenu";

type SiteHeaderProps = {
  mobileMenu?: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
  };
};

export function SiteHeader({ mobileMenu }: SiteHeaderProps = {}) {
  const [open, setOpen] = useState(false);
  const { user } = useSession();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const mobileOpen = mobileMenu?.open ?? open;
  const setMobileOpen = mobileMenu?.onOpenChange ?? setOpen;

  useIdleLogout(!!user);

  return (
    <header className="sticky top-0 z-50 border-b border-border/70 bg-background/85 backdrop-blur-xl">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-6 px-4 py-3 sm:px-6">
        {mobileMenu && (
          <button
            type="button"
            aria-label="Toggle dashboard menu"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen(!mobileOpen)}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border lg:hidden"
          >
            {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        )}
        <Logo />

        <nav className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={cn(
                "rounded-full px-2 py-2 text-base font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-navy xl:px-3.5",
                pathname === link.to && "bg-secondary text-navy",
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          {user ? (
            <AccountMenu />
          ) : (
            <>
              <Button asChild variant="ghost">
                <Link to="/auth">Sign in</Link>
              </Button>
              <Button asChild variant="brand">
                <Link to="/auth" search={{ tab: "register" }}>
                  Register
                </Link>
              </Button>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          {user && (
            <AccountMenu
              onNavigate={() => {
                setOpen(false);
                mobileMenu?.onOpenChange(false);
              }}
            />
          )}
          {!mobileMenu && (
            <button
              type="button"
              aria-label="Toggle menu"
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border"
            >
              {open ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          )}
        </div>
      </div>

      {open && !mobileMenu && (
        <div className="border-t border-border bg-background pb-5 pt-4 lg:hidden">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <nav className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {NAV_LINKS.map((link, index) => {
                const isActive = pathname === link.to;
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    aria-current={isActive ? "page" : undefined}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "flex min-h-11 items-center justify-center rounded-full px-3 py-2.5 text-center text-base font-medium transition-colors hover:bg-secondary hover:text-navy",
                      isActive ? "bg-secondary text-navy" : "text-muted-foreground",
                      index === NAV_LINKS.length - 1 && "col-span-2 sm:col-span-1 sm:col-start-2",
                    )}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>
            {!user && (
              <div className="mt-4 grid grid-cols-2 gap-2">
                <Button asChild variant="outline" className="w-full">
                  <Link to="/auth" onClick={() => setOpen(false)}>
                    Sign in
                  </Link>
                </Button>
                <Button asChild variant="brand" className="w-full">
                  <Link to="/auth" search={{ tab: "register" }} onClick={() => setOpen(false)}>
                    Register
                  </Link>
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
