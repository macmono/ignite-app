"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./icon";

// Five tabs fit a phone's bottom bar. A sixth feature should open from Home (like the Action log)
// or from one of these sections, rather than squeezing in a sixth tab.
const LINKS: { href: string; label: string; icon: IconName; also?: string[] }[] = [
  { href: "/leader", label: "Home", icon: "home", also: ["/leader/log", "/leader/campfire"] },
  { href: "/leader/plan", label: "Plan", icon: "calendar" },
  { href: "/leader/reports", label: "Reports", icon: "flag" },
  { href: "/leader/people", label: "People", icon: "users", also: ["/leader/groups"] },
  { href: "/leader/prayer", label: "Prayer", icon: "heart" },
];

const under = (path: string, href: string) => path === href || path.startsWith(`${href}/`);

export function LeaderNav() {
  const path = usePathname();
  return (
    <nav className="leader-nav" aria-label="Leader console">
      {LINKS.map((l) => {
        const current = (l.href === "/leader" ? path === "/leader" : under(path, l.href)) || (l.also ?? []).some((a) => under(path, a));
        return (
          <Link key={l.href} href={l.href} aria-current={current ? "page" : undefined}>
            <Icon name={l.icon} />
            <span>{l.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
