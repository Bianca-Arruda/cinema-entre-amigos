"use client";

import { useEffect } from "react";
import { getPreferences } from "@/lib/preferences";

export default function PreferencesProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  useEffect(() => {
    function applyPreferences() {
      const preferences = getPreferences();

      document.documentElement.classList.toggle(
        "cinema-reduce-animations",
        preferences.reduceAnimations
      );
    }

    applyPreferences();

    window.addEventListener(
      "cinema-preferences-updated",
      applyPreferences
    );

    return () => {
      window.removeEventListener(
        "cinema-preferences-updated",
        applyPreferences
      );
    };
  }, []);

  return (
    <>
      <style jsx global>{`
        .cinema-reduce-animations *,
        .cinema-reduce-animations *::before,
        .cinema-reduce-animations *::after {
          animation-duration: 0.01ms !important;
          animation-iteration-count: 1 !important;
          scroll-behavior: auto !important;
          transition-duration: 0.01ms !important;
        }
      `}</style>

      {children}
    </>
  );
}