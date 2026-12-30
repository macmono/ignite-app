"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./icon";

const TABS: { href: string; label: string; icon: IconName }[] = [
  { href: "/today", label: "Today", icon: "flame" },
  { href: "/group", label: "Share", icon: "chat" },
  { href: "/prayer", label: "Prayer", icon: "heart" },
  { href: "/me", label: "Me", icon: "user" },
];

export function YouthTabs() {
  const path = usePathname();
  return (
    <nav className="tabs" aria-label="Ignite">
      {TABS.map((t) => {
        const current = path === t.href || path.startsWith(`${t.href}/`);
        return (
          <Link key={t.href} href={t.href} aria-current={current ? "page" : undefined}>
            <Icon name={t.icon} />
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
