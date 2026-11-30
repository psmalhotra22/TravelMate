
"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  Route,
  IndianRupee,
  Wallet,
  MapPin,
  Plus,
  Download,
  Smartphone,
  X,
  Heart,
} from "lucide-react";

import StatsCard from "@/app/components/dashboard/StatsCard";
import AllowanceCard from "@/app/components/dashboard/AllowanceCard";
import RecentTravels from "@/app/components/dashboard/RecentTravels";
import {
  getAppSettings,
  type AppSettings,
} from "@/lib/app-settings";

interface TravelRecord {
  id: string;
  date: string;
  distance: number;
  amount: number;
  eligibleAmount?: number;
  createdAt?: string;
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
}

interface DashboardStats {
  totalDistance: number;
  totalExpenses: number;
  remainingAllowance: number;
  totalTrips: number;
}

const STORAGE_KEY = "travelmate_records_v1";

const DEFAULT_STATS: DashboardStats = {
  totalDistance: 0,
  totalExpenses: 0,
  remainingAllowance: 3000,
  totalTrips: 0,
};

export default function DashboardPage() {
  const deferredPrompt = useRef<BeforeInstallPromptEvent | null>(null);

  const [dashboardStats, setDashboardStats] =
    useState<DashboardStats>(DEFAULT_STATS);

  const [appSettings, setAppSettings] = useState<AppSettings>({
    ratePerKm: 5,
    monthlyLimit: 3000,
  });

  const [isInstallable, setIsInstallable] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [showInstallHelp, setShowInstallHelp] = useState(false);

  useEffect(() => {
    const updateDashboard = () => {
      const settings = getAppSettings();
      setAppSettings(settings);

      const now = new Date();
      const currentMonth = `${now.getFullYear()}-${String(
        now.getMonth() + 1
      ).padStart(2, "0")}`;

      let records: TravelRecord[] = [];

      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        records = saved ? JSON.parse(saved) : [];
      } catch {
        records = [];
      }

      const monthlyRecords = records
        .filter(
          (record) =>
            typeof record.date === "string" &&
            record.date.startsWith(currentMonth)
        )
        .sort(
          (a, b) =>
            a.date.localeCompare(b.date) ||
            (a.createdAt ?? "").localeCompare(b.createdAt ?? "")
        );

      const totalDistance = monthlyRecords.reduce(
        (sum, record) => sum + (Number(record.distance) || 0),
        0
      );

      const totalExpenses = totalDistance * settings.ratePerKm;

      let eligibleUsed = 0;

      for (const record of monthlyRecords) {
        const amount =
          (Number(record.distance) || 0) * settings.ratePerKm;

        const remaining = Math.max(
          0,
          settings.monthlyLimit - eligibleUsed
        );

        eligibleUsed += Math.min(amount, remaining);
      }

      setDashboardStats({
        totalDistance,
        totalExpenses,
        remainingAllowance: Math.max(
          0,
          settings.monthlyLimit - eligibleUsed
        ),
        totalTrips: monthlyRecords.length,
      });
    };

    const frame = requestAnimationFrame(updateDashboard);

    const handleSettingsUpdate = () => updateDashboard();

    window.addEventListener(
      "travelmate-settings-updated",
      handleSettingsUpdate
    );

    window.addEventListener("storage", handleSettingsUpdate);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener(
        "travelmate-settings-updated",
        handleSettingsUpdate
      );
      window.removeEventListener("storage", handleSettingsUpdate);
    };
  }, []);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const standalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        (navigator as Navigator & { standalone?: boolean }).standalone ===
          true;

      const userAgent = navigator.userAgent;

      const ios =
        /iPad|iPhone|iPod/.test(userAgent) ||
        (navigator.platform === "MacIntel" &&
          navigator.maxTouchPoints > 1);

      setIsInstalled(standalone);
      setIsIOS(ios);
    });

    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      deferredPrompt.current = event as BeforeInstallPromptEvent;
      setIsInstallable(true);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setIsInstallable(false);
      setShowInstallHelp(false);
      deferredPrompt.current = null;
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstall
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (deferredPrompt.current) {
      const promptEvent = deferredPrompt.current;

      await promptEvent.prompt();

      const choice = await promptEvent.userChoice;

      if (choice.outcome === "accepted") {
        setIsInstalled(true);
      }

      deferredPrompt.current = null;
      setIsInstallable(false);
      return;
    }

    setShowInstallHelp(true);
  };

  const stats = [
    {
      title: "Total Distance",
      value: `${dashboardStats.totalDistance.toLocaleString("en-IN")} KM`,
      description: "Travelled this month",
      icon: Route,
      color: "blue" as const,
    },
    {
      title: "Total Expenses",
      value: `₹${dashboardStats.totalExpenses.toLocaleString("en-IN", {
        maximumFractionDigits: 2,
      })}`,
      description: "Monthly travel expenses",
      icon: IndianRupee,
      color: "green" as const,
    },
    {
      title: "Remaining Allowance",
      value: `₹${dashboardStats.remainingAllowance.toLocaleString(
        "en-IN",
        { maximumFractionDigits: 2 }
      )}`,
      description: "Available monthly limit",
      icon: Wallet,
      color: "purple" as const,
    },
    {
      title: "Total Trips",
      value: dashboardStats.totalTrips.toString(),
      description: "Recorded this month",
      icon: MapPin,
      color: "orange" as const,
    },
  ];

  const usedAllowance = Math.max(
    0,
    appSettings.monthlyLimit - dashboardStats.remainingAllowance
  );

  return (
    <div className="dashboard-page">
      <div className="page-heading">
        <div>
          <span className="dashboard-eyebrow">
            TRAVEL OVERVIEW
          </span>

          <h1>Dashboard</h1>

          <p>
            Manage your daily journeys and monthly travel expenses.
          </p>
        </div>

        <Link href="/travel/add" className="primary-button">
          <Plus size={17} />
          Add Travel
        </Link>
      </div>

      {!isInstalled && (
        <section className="install-app-card">
          <div className="install-app-icon">
            <Smartphone size={27} />
          </div>

          <div className="install-app-content">
            <span className="install-app-eyebrow">
              TAKE TRAVELMATE WITH YOU
            </span>

            <h2>Install TravelMate</h2>

            <p>
              Add TravelMate to your home screen for quick and easy
              access to your travel records.
            </p>
          </div>

          <button
            type="button"
            className="install-app-button"
            onClick={handleInstall}
          >
            <Download size={17} />
            Install App
          </button>

          {showInstallHelp && (
            <div className="install-app-help">
              <button
                type="button"
                className="install-help-close"
                onClick={() => setShowInstallHelp(false)}
                aria-label="Close installation instructions"
              >
                <X size={17} />
              </button>

              {isIOS ? (
                <>
                  <strong>Install on iPhone or iPad</strong>
                  <ol>
                    <li>Open this website in Safari.</li>
                    <li>Tap the Share icon at the bottom.</li>
                    <li>Select Add to Home Screen.</li>
                    <li>Tap Add to finish installation.</li>
                  </ol>
                </>
              ) : isInstallable ? (
                <strong>
                  Tap Install App to install TravelMate on your device.
                </strong>
              ) : (
                <>
                  <strong>Install TravelMate from your browser</strong>
                  <p>
                    Open this website in Chrome or another supported
                    browser. Open the browser menu and select Install app
                    or Add to Home screen, if available.
                  </p>
                </>
              )}
            </div>
          )}
        </section>
      )}

      <div className="stats-grid">
        {stats.map((stat) => (
          <StatsCard key={stat.title} {...stat} />
        ))}
      </div>

      <div className="dashboard-grid">
        <RecentTravels />

        <AllowanceCard
          limit={appSettings.monthlyLimit}
          used={usedAllowance}
        />
      </div>

      <footer className="dashboard-footer">
        <div className="footer-main">
          <span>TravelMate © 2026</span>
          <span>Travel smarter. Track better.</span>
        </div>

        <div className="dashboard-developer-credit">
          <span>
            Crafted with 
          </span>
          <strong>Parminder Singh</strong>
          <small>Creator & Developer</small>
        </div>
      </footer>
    </div>
  );
}
