import React from "react";
import { Text, useColorModeValue } from "@chakra-ui/react";
import { LiquidGlassTrack } from "./LiquidGlassTrack";

export interface SegmentedPickerProps {
  options: string[];
  selected: number;
  onSelect: (index: number) => void;
  ariaLabel?: string;
}

const SegmentedPicker = ({
  options,
  selected,
  onSelect,
  ariaLabel = "View options",
}: SegmentedPickerProps) => {
  const activeColor = useColorModeValue("#111827", "#FFFFFF");
  const inactiveColor = useColorModeValue("#374151", "#D1D5DB");

  return (
    <LiquidGlassTrack
      ariaLabel={ariaLabel}
      variant="embedded"
      selectedIndex={selected}
      onSelect={onSelect}
      compact
      minItemHeight={40}
      w="100%"
      maxW="100%"
      items={options.map((option) => ({
        key: option,
        label: option,
        content: ({ isActive }) => (
          <Text
            as="span"
            fontSize="sm"
            fontWeight={isActive ? 600 : 500}
            color={isActive ? activeColor : inactiveColor}
            noOfLines={1}
            whiteSpace="nowrap"
          >
            {option}
          </Text>
        ),
      }))}
    />
  );
};

export default SegmentedPicker;
