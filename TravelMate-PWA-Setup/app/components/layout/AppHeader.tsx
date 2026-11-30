"use client";

import { useEffect, useState } from "react";
import { MapPin, Bell, Download, X, Smartphone, Share } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

export default function AppHeader() {
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [showInstallHelp, setShowInstallHelp] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const standaloneQuery = window.matchMedia("(display-mode: standalone)");
    const checkInstalled = () => {
      const iosStandalone =
        "standalone" in window.navigator &&
        Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);

      setIsInstalled(standaloneQuery.matches || iosStandalone);
    };

    const checkIOS = () => {
      setIsIOS(/iphone|ipad|ipod/i.test(window.navigator.userAgent));
    };

    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };

    const handleInstalled = () => {
      setIsInstalled(true);
      setInstallPrompt(null);
      setShowInstallHelp(false);
    };

    checkInstalled();
    checkIOS();

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleInstalled);
    standaloneQuery.addEventListener("change", checkInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleInstalled);
      standaloneQuery.removeEventListener("change", checkInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (installPrompt) {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;

      if (choice.outcome === "accepted") {
        setInstallPrompt(null);
      }
      return;
    }

    setShowInstallHelp(true);
  };

  return (
    <>
      <header className="topbar">
        <div className="topbar-left">
          <div className="topbar-location">
            <MapPin size={17} />
            <span>Batala, Punjab</span>
          </div>
        </div>

        <div className="topbar-right">
          {!isInstalled && (
            <button
              type="button"
              className="install-app-button"
              onClick={handleInstall}
              aria-label="Install TravelMate app"
            >
              <Download size={17} />
              <span>Install App</span>
            </button>
          )}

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

      {showInstallHelp && (
        <div
          className="pwa-help-backdrop"
          role="presentation"
          onClick={() => setShowInstallHelp(false)}
        >
          <section
            className="pwa-help-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-help-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="pwa-help-close"
              onClick={() => setShowInstallHelp(false)}
              aria-label="Close install instructions"
            >
              <X size={20} />
            </button>

            <div className="pwa-help-icon">
              {isIOS ? <Share size={25} /> : <Smartphone size={25} />}
            </div>

            <h2 id="pwa-help-title">Install TravelMate</h2>

            {isIOS ? (
              <ol>
                <li>Open this website in Safari.</li>
                <li>Tap the Share button at the bottom of Safari.</li>
                <li>Choose “Add to Home Screen”.</li>
                <li>Tap “Add” to install TravelMate.</li>
              </ol>
            ) : (
              <ol>
                <li>Open this website in Chrome or another supported browser.</li>
                <li>Open the browser menu (⋮).</li>
                <li>Choose “Install app” or “Add to Home screen”.</li>
                <li>Confirm the installation.</li>
              </ol>
            )}

            <button
              type="button"
              className="pwa-help-done"
              onClick={() => setShowInstallHelp(false)}
            >
              Got it
            </button>
          </section>
        </div>
      )}
    </>
  );
}
