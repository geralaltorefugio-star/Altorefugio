import React, { createContext, useContext, useEffect, useState } from "react";

type Theme = "light" | "dark";
const THEME_KEY = "alto-refugio-appearance";

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
  switchable: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

interface ThemeProviderProps {
  children: React.ReactNode;
  defaultTheme?: Theme;
  switchable?: boolean;
}

function readTheme(defaultTheme: Theme): Theme {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved) {
      const value = JSON.parse(saved) as { theme?: unknown };
      if (value.theme === "dark") return "dark";
      if (value.theme === "light") return "light";
      // Preferences from the retired classic/custom modes now resolve to light.
      if (value.theme === "classic" || value.theme === "custom") return "light";
    }

    const legacy = localStorage.getItem("alto-refugio-theme") ?? localStorage.getItem("theme");
    if (legacy === "dark") return "dark";
    if (legacy === "light") return "light";
  } catch {
    // Keep the default appearance when storage is unavailable or invalid.
  }
  return defaultTheme;
}

export function ThemeProvider({ children, defaultTheme = "light", switchable = true }: ThemeProviderProps) {
  const [theme, setTheme] = useState<Theme>(() => switchable ? readTheme(defaultTheme) : defaultTheme);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", theme === "dark");
    root.classList.remove("classic", "custom");
    root.dataset.theme = theme;
    root.style.colorScheme = theme;

    if (switchable) {
      try {
        localStorage.setItem(THEME_KEY, JSON.stringify({ theme }));
        localStorage.removeItem("alto-refugio-theme");
        localStorage.removeItem("theme");
      } catch {
        // The selected theme still applies for the current session.
      }
    }
  }, [theme, switchable]);

  const toggleTheme = () => setTheme((current) => current === "dark" ? "light" : "dark");

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, switchable }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used within ThemeProvider");
  return context;
}
