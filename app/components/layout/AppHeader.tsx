
"use client";

import Link from "next/link";
import { MapPin, Bell, Plane } from "lucide-react";

export default function AppHeader() {
  return (
    <header className="topbar">
      <div className="topbar-left">
        <Link href="/dashboard" className="mobile-brand">
          <div className="mobile-brand-icon">
            <Plane size={19} />
          </div>
          <div>
            <strong>TravelMate</strong>
            <span>Travel Expense Manager</span>
          </div>
        </Link>

        <div className="topbar-location">
          <MapPin size={17} />
          <span>Batala, Punjab</span>
        </div>
      </div>

      <div className="topbar-right">
        <button
          type="button"
          className="notification-button"
          aria-label="Notifications"
        >
          <Bell size={19} />
        </button>

        <div className="profile">
          <div className="profile-avatar">PS</div>

          <div className="profile-info">
            <strong>Parminder Singh</strong>
            <span>Personal Workspace</span>
          </div>
        </div>
      </div>
    </header>
  );
}
