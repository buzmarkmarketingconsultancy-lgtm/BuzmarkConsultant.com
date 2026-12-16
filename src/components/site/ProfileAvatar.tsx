import { Camera, Loader2 } from "lucide-react";
import { useSession, useProfile } from "@/hooks/use-auth";
import { useAvatarUpload, useAvatarUrl } from "@/hooks/use-avatar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

/** Visual-only avatar circle for the current user. */
export function AvatarCircle({ className }: { className?: string }) {
  const { user } = useSession();
  const { data: profile } = useProfile();
  const { data: url } = useAvatarUrl(profile?.avatar_url);

  const initials = (
    profile?.first_name?.[0] ??
    profile?.email?.[0] ??
    user?.email?.[0] ??
    "?"
  ).toUpperCase();

  return (
    <Avatar className={cn("size-10 ring-2 ring-brand/40", className)}>
      {url && <AvatarImage src={url} alt="Profile photo" />}
      <AvatarFallback className="bg-gradient-brand text-sm font-bold text-brand-foreground">
        {initials}
      </AvatarFallback>
    </Avatar>
  );
}

/** Standalone clickable avatar that uploads a photo. */
export function ProfileAvatar({ className }: { className?: string }) {
  const { user } = useSession();
  const { input, open, uploading } = useAvatarUpload();
  if (!user) return null;

  return (
    <>
      {input}
      <button
        type="button"
        aria-label="Upload profile photo"
        title="Upload profile photo"
        onClick={open}
        className={cn(
          "group relative inline-flex size-10 shrink-0 items-center justify-center rounded-full transition hover:ring-brand",
          className,
        )}
      >
        <AvatarCircle />
        <span className="absolute inset-0 flex items-center justify-center rounded-full bg-navy/60 opacity-0 transition group-hover:opacity-100">
          {uploading ? (
            <Loader2 className="size-4 animate-spin text-navy-foreground" />
          ) : (
            <Camera className="size-4 text-navy-foreground" />
          )}
        </span>
      </button>
    </>
  );
}
