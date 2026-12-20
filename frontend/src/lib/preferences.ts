export type StreamQuality = "low" | "medium" | "high";

export interface Preferences {
  reduceAnimations: boolean;
  streamQuality: StreamQuality;
  enableAudio: boolean;
}

export const PREFERENCES_STORAGE_KEY = "cinema_preferences";

export const defaultPreferences: Preferences = {
  reduceAnimations: false,
  streamQuality: "medium",
  enableAudio: true,
};

export function getPreferences(): Preferences {
  if (typeof window === "undefined") {
    return defaultPreferences;
  }

  try {
    const saved = localStorage.getItem(PREFERENCES_STORAGE_KEY);

    if (!saved) {
      return defaultPreferences;
    }

    const parsed = JSON.parse(saved);

    return {
      ...defaultPreferences,
      ...parsed,
    };
  } catch {
    return defaultPreferences;
  }
}

export function notifyPreferencesChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new Event("cinema-preferences-updated")
    );
  }
}