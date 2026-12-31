import React from "react";
import {
  Box,
  Flex,
  Heading,
  Select,
  Text,
  useColorModeValue,
  VStack,
} from "@chakra-ui/react";
import { PageLabels, Pages } from "../Pages";
import { useLocalStorage } from "usehooks-ts";

export const defaultTabs: PageLabels[] = ["Trending", "Search"];

const TabSelectorPage = () => {
  const bgColor = useColorModeValue("#FFFFFF", "#1C1C1E");
  const borderColor = useColorModeValue(
    "rgba(60, 60, 67, 0.14)",
    "rgba(255, 255, 255, 0.12)"
  );
  const mutedColor = useColorModeValue("#5B616E", "#A1A7B3");
  const [tabs, setTabs] = useLocalStorage<(PageLabels | "")[]>(
    "tabs-v2",
    defaultTabs
  );

  const slotPages = Pages.filter((page) =>
    page.visibleOn.includes("tabSelector")
  );

  const setSlot = (slotIdx: number, label: PageLabels | "") => {
    setTabs((curr) => {
      const next: (PageLabels | "")[] = [curr?.[0] || "Trending", curr?.[1] || "Search"];
      next[slotIdx] = label;
      return next;
    });
  };

  return (
    <VStack spacing={4} align="stretch" w="100%">
      <Text fontSize="sm" color={mutedColor}>
        Choose which two shortcuts appear between Downloads and Settings in the floating mobile bottom bar.
      </Text>

      <Flex
        bg={bgColor}
        border="1px solid"
        borderColor={borderColor}
        borderRadius="16px"
        p={4}
        direction="column"
        gap={3}
      >
        <Box>
          <Heading as="h3" size="xs" mb={1.5}>
            Middle Left Slot (Position 1)
          </Heading>
          <Select
            aria-label="Mobile bottom bar position 1"
            value={tabs[0] || "Trending"}
            onChange={(e) => setSlot(0, e.target.value as PageLabels)}
          >
            {slotPages.map((p) => (
              <option key={p.url} value={p.label}>
                {p.label}
              </option>
            ))}
          </Select>
        </Box>

        <Box>
          <Heading as="h3" size="xs" mb={1.5}>
            Middle Right Slot (Position 2)
          </Heading>
          <Select
            aria-label="Mobile bottom bar position 2"
            value={tabs[1] || "Search"}
            onChange={(e) => setSlot(1, e.target.value as PageLabels)}
          >
            {slotPages.map((p) => (
              <option key={p.url} value={p.label}>
                {p.label}
              </option>
            ))}
          </Select>
        </Box>
      </Flex>

      <Box
        bg={bgColor}
        border="1px solid"
        borderColor={borderColor}
        borderRadius="16px"
        p={4}
      >
        <Text fontSize="xs" fontWeight={600} color={mutedColor} mb={2}>
          Preview order
        </Text>
        <Flex gap={2} fontSize="xs" fontWeight={600} textAlign="center" flexWrap="wrap">
          <Box flex={1} minW="70px" py={2} px={2} borderRadius="10px" bg="grayAlpha.200">
            Downloads
          </Box>
          <Box flex={1} minW="70px" py={2} px={2} borderRadius="10px" bg="blue.500" color="white">
            {tabs[0] || "Trending"}
          </Box>
          <Box flex={1} minW="70px" py={2} px={2} borderRadius="10px" bg="blue.500" color="white">
            {tabs[1] || "Search"}
          </Box>
          <Box flex={1} minW="70px" py={2} px={2} borderRadius="10px" bg="grayAlpha.200">
            Settings
          </Box>
        </Flex>
      </Box>
    </VStack>
  );
};

export default TabSelectorPage;
