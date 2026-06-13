"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

const navLinks = [
  { href: "/dashboard", label: "Overview" },
  { href: "/audits", label: "Audits" },
  { href: "/repos", label: "Repos" },
  { href: "/settings", label: "Settings" }
];

export function DashboardNav() {
  const pathname = usePathname();

  return (
    <nav className="flex items-center gap-6 text-sm text-muted-foreground">
      {navLinks.map((link) => {
        const isActive =
          pathname === link.href ||
          (link.href !== "/dashboard" && pathname.startsWith(link.href));
        return (
          <Link
            key={link.href}
            href={link.href}
            className={cn(
              "transition-colors hover:text-foreground",
              isActive && "text-foreground"
            )}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
