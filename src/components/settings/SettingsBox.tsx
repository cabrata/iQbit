import React, { PropsWithChildren } from "react";
import { Flex, Heading, useColorModeValue } from "@chakra-ui/react";

const SettingsBox = (props: PropsWithChildren<{ title?: string }>) => {
  const borderColor = useColorModeValue(
    "rgba(60, 60, 67, 0.14)",
    "rgba(255, 255, 255, 0.12)"
  );
  const backgroundColor = useColorModeValue("#FFFFFF", "#1C1C1E");

  return (
    <Flex
      border={props.title ? "1px solid" : undefined}
      borderColor={borderColor}
      flexDirection="column"
      px={props.title ? 5 : 0}
      py={props.title ? 5 : 2}
      mb={4}
      rounded="16px"
      gap={4}
      backgroundColor={props.title ? backgroundColor : undefined}
    >
      {props.title && (
        <Heading as="h2" size="sm" fontWeight={600}>
          {props.title}
        </Heading>
      )}
      {props.children}
    </Flex>
  );
};

export default SettingsBox;
