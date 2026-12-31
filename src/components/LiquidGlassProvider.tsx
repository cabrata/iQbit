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
}

const LiquidGlassContext = createContext<LiquidGlassContextValue>({
  glassMode: "liquid",
  setGlassMode: () => {},
  showDesktopPill: true,
  setShowDesktopPill: () => {},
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

  useEffect(() => {
    document.documentElement.dataset.glassMode = glassMode;
  }, [glassMode]);

  return (
    <LiquidGlassContext.Provider
      value={{
        glassMode,
        setGlassMode,
        showDesktopPill,
        setShowDesktopPill,
      }}
    >
      {children}
    </LiquidGlassContext.Provider>
  );
};
