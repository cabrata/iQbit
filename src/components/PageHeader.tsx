import React, { ReactNode } from "react";
import {
  Flex,
  Heading,
  IconButton,
  Text,
  Tooltip,
  useColorModeValue,
} from "@chakra-ui/react";
import { IoAdd, IoChevronBack } from "react-icons/io5";

export interface PageHeaderProps {
  title: string;
  subtitle?: string;
  onAddButtonClick?: () => void;
  isHomeHeader?: boolean;
  buttonLabel?: string;
  onBackButtonPress?: () => void;
  rightSlot?: ReactNode;
}

const PageHeader = (props: PageHeaderProps) => {
  const subtitleColor = useColorModeValue("#6B7280", "#9CA3AF");
  const rightSlotBg = useColorModeValue("#FFFFFF", "#1C1C1E");
  const borderColor = useColorModeValue(
    "rgba(60, 60, 67, 0.14)",
    "rgba(255, 255, 255, 0.12)"
  );

  return (
    <Flex
      as="header"
      w="100%"
      justifyContent="space-between"
      alignItems="center"
      gap={3}
      mb={5}
      flexWrap="wrap"
    >
      <Flex gap={2} alignItems="center" minW={0} flex={1}>
        {props.onBackButtonPress && (
          <IconButton
            aria-label="Go back"
            variant="ghost"
            icon={<IoChevronBack size={22} />}
            onClick={props.onBackButtonPress}
            minW="44px"
            minH="44px"
            borderRadius="10px"
          />
        )}
        <Flex flexDirection="column" minW={0}>
          <Heading
            as="h1"
            fontSize={{ base: "2xl", md: "3xl" }}
            fontWeight={700}
            letterSpacing="-0.025em"
            lineHeight="1.15"
            noOfLines={1}
          >
            {props.title}
          </Heading>
          {props.subtitle && (
            <Text fontSize="sm" color={subtitleColor} mt={0.5} noOfLines={2}>
              {props.subtitle}
            </Text>
          )}
        </Flex>
      </Flex>

      <Flex alignItems="center" gap={2} flexShrink={0}>
        {props.rightSlot && (
          <Flex
            alignItems="center"
            gap={1}
            bg={rightSlotBg}
            border="1px solid"
            borderColor={borderColor}
            borderRadius="12px"
            p={1}
          >
            {props.rightSlot}
          </Flex>
        )}
        {props.onAddButtonClick && (
          <Tooltip label={props.buttonLabel || "Add"} hasArrow>
            <IconButton
              aria-label={props.buttonLabel || "Add"}
              icon={<IoAdd size={24} />}
              onClick={props.onAddButtonClick}
              minW="44px"
              minH="44px"
              borderRadius="12px"
              bg="#007AFF"
              color="white"
              _hover={{ bg: "#0062CC" }}
              _active={{ bg: "#004999" }}
            />
          </Tooltip>
        )}
      </Flex>
    </Flex>
  );
};

export default PageHeader;
