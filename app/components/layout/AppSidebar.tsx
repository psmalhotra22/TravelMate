
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  PlusCircle,
  History,
  CalendarDays,
  Settings,
  Wallet,
  Plane,
  Heart,
} from "lucide-react";

const menuItems = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "Add Travel",
    href: "/travel/add",
    icon: PlusCircle,
  },
  {
    label: "Travel History",
    href: "/travel/history",
    icon: History,
  },
  {
    label: "Monthly Records",
    href: "/monthly",
    icon: CalendarDays,
  },
  {
    label: "Settings",
    href: "/settings",
    icon: Settings,
  },
];

export default function AppSidebar() {
  const pathname = usePathname();

  return (
    <aside className="sidebar">
      <Link href="/dashboard" className="brand">
        <div className="brand-icon">
          <Plane size={23} />
        </div>

        <div className="brand-text">
          <span className="brand-name">TravelMate</span>
          <span className="brand-subtitle">
            Travel Expense Manager
          </span>
        </div>
      </Link>

      <div className="sidebar-label">WORKSPACE</div>

      <nav className="sidebar-nav">
        {menuItems.map((item) => {
          const Icon = item.icon;

          const active =
            pathname === item.href ||
            (item.href !== "/dashboard" &&
              pathname.startsWith(item.href + "/"));

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`nav-link ${active ? "active" : ""}`}
            >
              <Icon size={19} strokeWidth={1.9} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="sidebar-bottom">
        <div className="sidebar-help">
          <div className="help-icon">
            <Wallet size={21} />
          </div>

          <strong>Monthly Allowance</strong>
          <span>₹3,000 available limit</span>

          <div className="help-progress">
            <div />
          </div>

          <small>Track your monthly travel expenses</small>
        </div>

        <div className="sidebar-version">
          TravelMate · Version 1.0
        </div>

        <div className="sidebar-credit">
          <span className="credit-label">
            CRAFTED WITH <Heart size={11} fill="currentColor" />
          </span>
          <strong>Parminder Singh</strong>
          <span className="credit-role">
            Creator & Developer
          </span>
        </div>
      </div>
    </aside>
  );
}
