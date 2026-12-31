import React from "react";
import {
  Box,
  FormControl,
  FormLabel,
  Switch,
  Text,
  useColorMode,
  useColorModeValue,
} from "@chakra-ui/react";
import SettingsBox from "../SettingsBox";
import SegmentedPicker from "../../SegmentedPicker";
import { GlassMode, useLiquidGlass } from "../../LiquidGlassProvider";
import FontSizeSelection from "../../../pages/FontSizeSelection";

const GLASS_MODES: GlassMode[] = ["liquid", "frosted", "solid"];

const AppearancePage: React.FC = () => {
  const { colorMode, setColorMode } = useColorMode();
  const {
    glassMode,
    setGlassMode,
    showDesktopPill,
    setShowDesktopPill,
    reduceMotion,
    setReduceMotion,
  } = useLiquidGlass();
  const mutedColor = useColorModeValue("#4B5563", "#A1A7B3");

  return (
    <>
      <SettingsBox title="Color Theme">
        <Box maxW="360px">
          <SegmentedPicker
            ariaLabel="Color theme"
            options={["Light", "Dark"]}
            selected={colorMode === "dark" ? 1 : 0}
            onSelect={(idx) => setColorMode(idx === 1 ? "dark" : "light")}
          />
        </Box>
        <Text fontSize="xs" color={mutedColor}>
          Both themes keep high contrast surfaces for torrent data and controls.
        </Text>
      </SettingsBox>

      <SettingsBox title="Liquid Glass Material">
        <Box maxW="420px">
          <SegmentedPicker
            ariaLabel="Liquid Glass rendering mode"
            options={["Liquid", "Frosted", "Solid"]}
            selected={Math.max(0, GLASS_MODES.indexOf(glassMode))}
            onSelect={(idx) => setGlassMode(GLASS_MODES[idx] || "liquid")}
          />
        </Box>
        <Text fontSize="xs" color={mutedColor}>
          Liquid uses lightweight convex edge refraction on Chromium browsers for the floating dock, bottom tab bar, and segmented controls. Frosted uses GPU blur only. Solid disables transparency for maximum legibility and battery savings.
        </Text>
        <FormControl display="flex" alignItems="center" justifyContent="space-between" pt={1}>
          <FormLabel fontSize="sm" mb={0}>
            Show draggable transfer dock on desktop and tablet
          </FormLabel>
          <Switch
            isChecked={showDesktopPill}
            onChange={(e) => setShowDesktopPill(e.target.checked)}
          />
        </FormControl>
      </SettingsBox>

      <SettingsBox title="Motion">
        <FormControl display="flex" alignItems="center" justifyContent="space-between">
          <Box pr={4}>
            <FormLabel fontSize="sm" mb={0.5}>
              Reduce Animations
            </FormLabel>
            <Text fontSize="xs" color={mutedColor}>
              Disables Liquid Glass spring stretch, jelly settle, hover sheen, and page/tab transitions. Your operating system reduced-motion setting is also respected automatically.
            </Text>
          </Box>
          <Switch
            aria-label="Reduce Animations"
            isChecked={reduceMotion}
            onChange={(e) => setReduceMotion(e.target.checked)}
          />
        </FormControl>
      </SettingsBox>

      <SettingsBox title="Text Scale">
        <FontSizeSelection />
      </SettingsBox>
    </>
  );
};

export default AppearancePage;
