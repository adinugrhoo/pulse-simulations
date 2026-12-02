import Image from "next/image";
import { cn } from "@/lib/cn";

/** Pulse's venue assets, as the default mobile screens already use them. */
export const VENUE = {
  name: "Canton Paradise",
  logo: "/figma/mobile-menu/logo.png",
  /** The room: the login film, used as the welcome backdrop and the menu's hero. */
  room: "/figma/mobile-login/bg.gif",
} as const;

/**
 * The venue's logo set like lokkee's wordmark: a sticker with a white rim, so a
 * dark mark reads on top of a photograph.
 */
export function Wordmark({ className }: { className?: string }) {
  return (
    <div className={cn("relative", className)}>
      <Image
        src={VENUE.logo}
        alt={VENUE.name}
        fill
        sizes="320px"
        className="object-contain"
        style={{
          filter:
            "drop-shadow(0 0 1.5px #fff) drop-shadow(0 0 1.5px #fff) drop-shadow(0 0 2px #fff) drop-shadow(0 0 3px #fff) drop-shadow(0 6px 14px rgba(0,0,0,.35))",
        }}
        priority
      />
    </div>
  );
}
