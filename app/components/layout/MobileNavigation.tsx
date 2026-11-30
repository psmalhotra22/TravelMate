
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  PlusCircle,
  History,
  CalendarDays,
  Settings,
} from "lucide-react";

const items = [
  {
    label: "Home",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "Add",
    href: "/travel/add",
    icon: PlusCircle,
  },
  {
    label: "History",
    href: "/travel/history",
    icon: History,
  },
  {
    label: "Monthly",
    href: "/monthly",
    icon: CalendarDays,
  },
  {
    label: "Settings",
    href: "/settings",
    icon: Settings,
  },
];

export default function MobileNavigation() {
  const pathname = usePathname();

  return (
    <nav className="mobile-navigation">
      {items.map((item) => {
        const Icon = item.icon;

        const active =
          pathname === item.href ||
          (item.href !== "/dashboard" &&
            pathname.startsWith(item.href + "/"));

        return (
          <Link
            key={item.href}
            href={item.href}
            className={`mobile-nav-item ${active ? "active" : ""}`}
          >
            <Icon size={21} />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
