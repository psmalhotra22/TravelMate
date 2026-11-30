
export const SETTINGS_STORAGE_KEY = "travelmate_app_settings_v1";

export interface AppSettings {
  ratePerKm: number;
  monthlyLimit: number;
}

export const DEFAULT_SETTINGS: AppSettings = {
  ratePerKm: 5,
  monthlyLimit: 3000,
};

export function getAppSettings(): AppSettings {
  if (typeof window === "undefined") {
    return DEFAULT_SETTINGS;
  }

  try {
    const saved = localStorage.getItem(SETTINGS_STORAGE_KEY);

    if (!saved) return DEFAULT_SETTINGS;

    const parsed = JSON.parse(saved) as Partial<AppSettings>;

    return {
      ratePerKm:
        typeof parsed.ratePerKm === "number" &&
        Number.isFinite(parsed.ratePerKm) &&
        parsed.ratePerKm > 0
          ? parsed.ratePerKm
          : DEFAULT_SETTINGS.ratePerKm,
      monthlyLimit:
        typeof parsed.monthlyLimit === "number" &&
        Number.isFinite(parsed.monthlyLimit) &&
        parsed.monthlyLimit >= 0
          ? parsed.monthlyLimit
          : DEFAULT_SETTINGS.monthlyLimit,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveAppSettings(settings: AppSettings): void {
  localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  window.dispatchEvent(new Event("travelmate-settings-updated"));
}
