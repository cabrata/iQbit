import React, { Dispatch, SetStateAction, useState } from "react";
import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  Select,
  Text,
  useColorModeValue,
  useDisclosure,
  UseDisclosureReturn,
} from "@chakra-ui/react";
import { IoClose, IoFilter } from "react-icons/io5";
import { smartMap } from "../utils/smartMap";
import { Input } from "@chakra-ui/input";

const qualities = ["720p", "1080p", "2160p"] as const;
export type videoQualities = typeof qualities[number];

export type useFilterStateReturn = {
  qualitySelected: videoQualities | undefined;
  setQualitySelected: Dispatch<SetStateAction<videoQualities | undefined>>;
  sourceList: string[];
  setSourceList: Dispatch<SetStateAction<string[]>>;
  selectedSource: string;
  setSelectedSource: Dispatch<SetStateAction<string>>;
  minSeeds: string;
  setMinSeeds: Dispatch<SetStateAction<string>>;
};

export function useFilterState(): useFilterStateReturn {
  const [qualitySelected, setQualitySelected] = useState<videoQualities>();
  const [sourceList, setSourceList] = useState<string[]>([]);
  const [selectedSource, setSelectedSource] = useState<string>("");
  const [minSeeds, setMinSeeds] = useState<string>("0");

  return {
    qualitySelected,
    setQualitySelected,
    sourceList,
    setSourceList,
    selectedSource,
    setSelectedSource,
    minSeeds,
    setMinSeeds,
  };
}

export const FilterHeading = ({
  disclosure,
  indicator,
}: {
  disclosure: UseDisclosureReturn;
  indicator?: number;
}) => (
  <Flex
    px={4}
    py={3.5}
    as="button"
    type="button"
    aria-expanded={disclosure.isOpen}
    onClick={disclosure.onToggle}
    w="100%"
    rounded="12px"
    alignItems="center"
    justifyContent="space-between"
    gap={2}
  >
    <Heading as="span" size="sm" fontWeight={600}>
      Filters
      {indicator ? (
        <Badge colorScheme="blue" borderRadius="full" ml={2}>
          {indicator}
        </Badge>
      ) : null}
    </Heading>
    {disclosure.isOpen ? <IoClose aria-hidden="true" /> : <IoFilter aria-hidden="true" />}
  </Flex>
);

const Filters = (state: useFilterStateReturn) => {
  const filterDisclosure = useDisclosure();
  const backgroundColor = useColorModeValue("#FFFFFF", "#1C1C1E");
  const borderColor = useColorModeValue(
    "rgba(60, 60, 67, 0.14)",
    "rgba(255, 255, 255, 0.12)"
  );

  const inputSizes = { base: "md", lg: "sm" };

  return (
    <Box
      bgColor={backgroundColor}
      border="1px solid"
      borderColor={borderColor}
      rounded="14px"
      w="100%"
    >
      <FilterHeading disclosure={filterDisclosure} />
      <Flex
        px={4}
        pb={4}
        hidden={!filterDisclosure.isOpen}
        mt={1}
        gap={3}
        wrap={{ base: "wrap", lg: "nowrap" }}
        className="iqbit-tab-enter"
      >
        <Flex width="100%">
          {smartMap([...qualities], (qual, { isLast, isFirst }) => (
            <Button
              key={qual}
              width={{ base: "100%", lg: undefined }}
              size={inputSizes}
              variant={state.qualitySelected === qual ? "solid" : "outline"}
              colorScheme={state.qualitySelected === qual ? "blue" : "gray"}
              roundedRight={isFirst ? 0 : undefined}
              roundedLeft={isLast ? 0 : undefined}
              rounded={!isFirst && !isLast ? 0 : undefined}
              onClick={() =>
                state.setQualitySelected((curr) =>
                  curr === qual ? undefined : qual
                )
              }
            >
              {qual}
            </Button>
          ))}
        </Flex>
        <Select
          width="100%"
          size={inputSizes}
          aria-label="Filter sources"
          placeholder="Filter Sources..."
          value={state.selectedSource}
          onChange={(event) => state.setSelectedSource(event.target.value)}
        >
          {state.sourceList.filter(Boolean).map((source, index) => (
            <option key={index} value={source}>
              {source}
            </option>
          ))}
        </Select>
        <Flex gap={2} alignItems="center" width={{ base: "100%", lg: "70%" }}>
          <Text whiteSpace="nowrap" fontSize="sm">
            Min Seeds
          </Text>
          <Input
            min={0}
            type="number"
            aria-label="Minimum seeds"
            size={inputSizes}
            value={state.minSeeds}
            onChange={(e) => state.setMinSeeds(e.target.value)}
          />
        </Flex>
      </Flex>
    </Box>
  );
};

export default Filters;
