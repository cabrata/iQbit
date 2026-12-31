import React, { ReactNode } from "react";
import { Box, Flex, Spinner, Text, useColorModeValue } from "@chakra-ui/react";

export const StatWithIcon = ({
  icon,
  label,
  lit,
  loading,
}: {
  icon: ReactNode;
  label: ReactNode;
  lit?: boolean;
  loading?: boolean;
}) => {
  const mutedText = useColorModeValue("#4B5563", "#A1A7B3");
  const litText = useColorModeValue("#111827", "#F2F2F7");
  const mutedIcon = useColorModeValue("#6B7280", "#9CA3AF");

  return (
    <Flex
      alignItems="center"
      justifyContent={{ base: "flex-start", lg: "flex-start" }}
      minW={0}
    >
      <Box
        opacity={lit ? 0.95 : 0.78}
        color={lit ? "blue.500" : mutedIcon}
        display="flex"
        alignItems="center"
        flexShrink={0}
      >
        {icon}
      </Box>
      {loading ? (
        <Spinner size="sm" ml={1.5} />
      ) : (
        <Text
          ml={1.5}
          fontWeight={500}
          noOfLines={1}
          fontSize="sm"
          color={lit ? litText : mutedText}
        >
          {label || (
            <Text as="span" color={mutedText}>
              N/A
            </Text>
          )}
        </Text>
      )}
    </Flex>
  );
};
