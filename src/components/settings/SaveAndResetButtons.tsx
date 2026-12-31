import React from "react";
import { Button, Flex, useColorModeValue, useToast } from "@chakra-ui/react";
import { useSettingsCtx } from "./useSettings";

const SaveAndResetButtons = () => {
  const bg = useColorModeValue("#FFFFFF", "#1C1C1E");
  const borderColor = useColorModeValue(
    "rgba(60, 60, 67, 0.16)",
    "rgba(255, 255, 255, 0.14)"
  );
  const toast = useToast();
  const { needsSaving, reset, saveSettings } = useSettingsCtx();

  if (!needsSaving) return null;

  return (
    <Flex
      position="sticky"
      bottom={{ base: "88px", md: "16px" }}
      zIndex={30}
      w="100%"
      bg={bg}
      border="1px solid"
      borderColor={borderColor}
      borderRadius="14px"
      p={3}
      gap={3}
      shadow="lg"
    >
      <Button flex={1} size="md" variant="outline" onClick={reset}>
        Reset
      </Button>
      <Button
        flex={1}
        colorScheme="blue"
        size="md"
        onClick={() => {
          saveSettings();
          toast({
            title: "Saving settings",
            status: "success",
            duration: 1800,
          });
        }}
      >
        Save Changes
      </Button>
    </Flex>
  );
};

export default SaveAndResetButtons;
