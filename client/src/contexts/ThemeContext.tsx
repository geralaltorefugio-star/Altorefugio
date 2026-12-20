import React, { createContext, useContext, useEffect, useState } from "react";

type Theme = "light" | "dark" | "classic" | "custom";
type CustomColors = { primary: string; accent: string };

const ORIGINAL_COLORS: CustomColors = { primary: "#1a0003", accent: "#b58b82" };
const THEME_KEY = "alto-refugio-appearance";

interface ThemeContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  customColors: CustomColors;
  setCustomColors: (colors: CustomColors) => void;
  resetCustomColors: () => void;
  switchable: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

interface ThemeProviderProps {
  children: React.ReactNode;
  defaultTheme?: Theme;
  switchable?: boolean;
}

function isTheme(value: unknown): value is Theme {
  return value === "light" || value === "dark" || value === "classic" || value === "custom";
}

function readPreferences(defaultTheme: Theme): { theme: Theme; colors: CustomColors } {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved) {
      const value = JSON.parse(saved) as { theme?: unknown; colors?: Partial<CustomColors> };
      return {
        theme: isTheme(value.theme) ? value.theme : defaultTheme,
        colors: {
          primary: /^#[0-9a-f]{6}$/i.test(value.colors?.primary ?? "") ? value.colors!.primary! : ORIGINAL_COLORS.primary,
          accent: /^#[0-9a-f]{6}$/i.test(value.colors?.accent ?? "") ? value.colors!.accent! : ORIGINAL_COLORS.accent,
        },
      };
    }
    // Migrate the previous simple preference; old automatic values are intentionally discarded.
    const legacy = localStorage.getItem("alto-refugio-theme") ?? localStorage.getItem("theme");
    if (legacy === "light" || legacy === "dark") return { theme: legacy, colors: ORIGINAL_COLORS };
  } catch {
    // Keep the default appearance when storage is unavailable or invalid.
  }
  return { theme: defaultTheme, colors: ORIGINAL_COLORS };
}

export function ThemeProvider({ children, defaultTheme = "classic", switchable = true }: ThemeProviderProps) {
  const [preferences, setPreferences] = useState(() => switchable ? readPreferences(defaultTheme) : { theme: defaultTheme, colors: ORIGINAL_COLORS });
  const { theme, colors } = preferences;

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", theme === "dark");
    root.classList.toggle("classic", theme === "classic");
    root.classList.toggle("custom", theme === "custom");
    root.dataset.theme = theme;
    root.style.colorScheme = theme === "dark" ? "dark" : "light";

    if (theme === "custom") {
      root.style.setProperty("--custom-primary", colors.primary);
      root.style.setProperty("--custom-primary-soft", colors.primary);
      root.style.setProperty("--custom-accent", colors.accent);
    } else {
      root.style.removeProperty("--custom-primary");
      root.style.removeProperty("--custom-primary-soft");
      root.style.removeProperty("--custom-accent");
    }

    if (switchable) {
      try {
        localStorage.setItem(THEME_KEY, JSON.stringify({ theme, colors }));
        localStorage.removeItem("alto-refugio-theme");
        localStorage.removeItem("theme");
      } catch {
        // The selected theme still applies for the current session.
      }
    }
  }, [theme, colors, switchable]);

  const setTheme = (next: Theme) => setPreferences((current) => ({ ...current, theme: next }));
  const setCustomColors = (next: CustomColors) => setPreferences((current) => ({ ...current, colors: next }));
  const resetCustomColors = () => setCustomColors(ORIGINAL_COLORS);
  const toggleTheme = () => setPreferences((current) => ({ ...current, theme: current.theme === "classic" ? "light" : current.theme === "light" ? "dark" : current.theme === "dark" ? "custom" : "classic" }));

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme, customColors: colors, setCustomColors, resetCustomColors, switchable }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used within ThemeProvider");
  return context;
}
