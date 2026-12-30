"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./icon";

const LINKS: { href: string; label: string; icon: IconName }[] = [
  { href: "/leader", label: "Home", icon: "home" },
  { href: "/leader/plan", label: "Plan", icon: "calendar" },
  { href: "/leader/reports", label: "Reports", icon: "flag" },
  { href: "/leader/people", label: "People", icon: "users" },
  { href: "/leader/prayer", label: "Prayer", icon: "heart" },
];

export function LeaderNav() {
  const path = usePathname();
  return (
    <nav className="leader-nav" aria-label="Leader console">
      {LINKS.map((l) => {
        const current = l.href === "/leader" ? path === "/leader" : path === l.href || path.startsWith(`${l.href}/`);
        return (
          <Link key={l.href} href={l.href} aria-current={current ? "page" : undefined}>
            <Icon name={l.icon} />
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
