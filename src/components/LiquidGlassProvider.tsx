import React, {
  createContext,
  PropsWithChildren,
  useContext,
  useEffect,
} from "react";
import { useLocalStorage } from "usehooks-ts";

export type GlassMode = "liquid" | "frosted" | "solid";

interface LiquidGlassContextValue {
  glassMode: GlassMode;
  setGlassMode: (mode: GlassMode) => void;
  showDesktopPill: boolean;
  setShowDesktopPill: (show: boolean) => void;
  reduceMotion: boolean;
  setReduceMotion: (reduce: boolean) => void;
}

const getInitialReduceMotion = () => {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
};

const LiquidGlassContext = createContext<LiquidGlassContextValue>({
  glassMode: "liquid",
  setGlassMode: () => {},
  showDesktopPill: true,
  setShowDesktopPill: () => {},
  reduceMotion: false,
  setReduceMotion: () => {},
});

export const useLiquidGlass = () => useContext(LiquidGlassContext);

export const LiquidGlassProvider = ({ children }: PropsWithChildren<{}>) => {
  const [glassMode, setGlassMode] = useLocalStorage<GlassMode>(
    "iqbit-glass-mode",
    "liquid"
  );
  const [showDesktopPill, setShowDesktopPill] = useLocalStorage<boolean>(
    "iqbit-desktop-pill",
    true
  );
  const [reduceMotion, setReduceMotion] = useLocalStorage<boolean>(
    "iqbit-reduce-motion",
    getInitialReduceMotion()
  );

  useEffect(() => {
    document.documentElement.dataset.glassMode = glassMode;
  }, [glassMode]);

  useEffect(() => {
    document.documentElement.dataset.reduceMotion = reduceMotion
      ? "true"
      : "false";
  }, [reduceMotion]);

  return (
    <LiquidGlassContext.Provider
      value={{
        glassMode,
        setGlassMode,
        showDesktopPill,
        setShowDesktopPill,
        reduceMotion,
        setReduceMotion,
      }}
    >
      {children}
    </LiquidGlassContext.Provider>
  );
};
