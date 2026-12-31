import { useWindowSize } from "usehooks-ts";

export const ScreenSize = {
  mobileMax: 767,
  tabletMin: 768,
  desktopMin: 1200,
  wideMin: 1440,
  large: 992,
};

export function useResponsiveLayout() {
  const { width = 0, height = 0 } = useWindowSize();
  // Default to desktop-safe layout before first measurement on wide monitors
  const w = width || (typeof window !== "undefined" ? window.innerWidth : 1280);
  const isMobile = w < ScreenSize.tabletMin;
  const isTablet = w >= ScreenSize.tabletMin && w < ScreenSize.desktopMin;
  const isDesktop = w >= ScreenSize.desktopMin;
  const isWide = w >= ScreenSize.wideMin;

  return {
    width: w,
    height,
    isMobile,
    isTablet,
    isDesktop,
    isWide,
    isLarge: !isMobile,
  };
}

export function useIsLargeScreen() {
  return useResponsiveLayout().isLarge;
}
