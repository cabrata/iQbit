import React, { PropsWithChildren } from "react";
import {
  Box,
  Button,
  ButtonGroup,
  Flex,
  Heading,
  Menu,
  MenuButton,
  MenuItem,
  MenuList,
  useColorModeValue,
} from "@chakra-ui/react";
import { useMutation } from "react-query";
import { TorrClient } from "../utils/TorrClient";
import { IoCheckmark, IoChevronDown, IoFilmOutline, IoTvOutline } from "react-icons/io5";
import { useLocalStorage } from "usehooks-ts";
import { pushToServarr } from "../utils/ServarrClient";

export interface TorrentDownloadBoxProps {
  title?: string;
  magnetURL?: string;
  onSelect?: () => Promise<string>;
  category?: string;
  existingTorrentHashes?: string[];
}

const getMagnetHash = (magnetURL?: string) => {
  if (!magnetURL?.startsWith("magnet:?")) return undefined;

  return new URLSearchParams(magnetURL.slice("magnet:?".length))
    .get("xt")
    ?.replace(/^urn:btih:/i, "")
    .toLowerCase();
};

const TorrentDownloadBox = ({
  magnetURL,
  title,
  onSelect,
  children,
  category,
  existingTorrentHashes = [],
}: PropsWithChildren<TorrentDownloadBoxProps>) => {
  const [sonarrUrl] = useLocalStorage("iqbit-sonarr-url", "");
  const [radarrUrl] = useLocalStorage("iqbit-radarr-url", "");

  const { mutate, isLoading, isSuccess } = useMutation(
    ["addBox", magnetURL || title || ""],
    (magnetURLParam: string) =>
      TorrClient.addTorrent("urls", magnetURLParam, category)
  );

  const {
    mutate: mutateSonarr,
    isLoading: isSonarrLoading,
    isSuccess: isSonarrSuccess,
  } = useMutation(["addBoxSonarr", title || ""], (magnetURLParam: string) =>
    pushToServarr("Sonarr", title || "Unknown", magnetURLParam)
  );

  const {
    mutate: mutateRadarr,
    isLoading: isRadarrLoading,
    isSuccess: isRadarrSuccess,
  } = useMutation(["addBoxRadarr", title || ""], (magnetURLParam: string) =>
    pushToServarr("Radarr", title || "Unknown", magnetURLParam)
  );

  const {
    mutate: callbackMutation,
    isLoading: callbackLoading,
    isSuccess: callbackSuccess,
  } = useMutation(
    ["addBoxWithCallback", title || ""],
    (target: "qbit" | "sonarr" | "radarr") =>
      Promise.all([onSelect!(), target] as const),
    {
      onSuccess: ([magnetUrlResult, target]) => {
        if (target === "sonarr") mutateSonarr(magnetUrlResult);
        else if (target === "radarr") mutateRadarr(magnetUrlResult);
        else mutate(magnetUrlResult);
      },
    }
  );

  const anyLoading =
    isLoading || callbackLoading || isSonarrLoading || isRadarrLoading;
  const anySuccess =
    isSuccess || callbackSuccess || isSonarrSuccess || isRadarrSuccess;
  const isAdded = existingTorrentHashes.includes(
    getMagnetHash(magnetURL) || ""
  );

  const bgColor = useColorModeValue("#FFFFFF", "#1C1C1E");
  const borderColor = useColorModeValue(
    "rgba(60, 60, 67, 0.14)",
    "rgba(255, 255, 255, 0.12)"
  );
  const menuBg = useColorModeValue("#FFFFFF", "#2C2C2E");
  const menuText = useColorModeValue("#111827", "#F2F2F7");

  return (
    <Flex
      p={3.5}
      bgColor={bgColor}
      border="1px solid"
      borderColor={borderColor}
      w="100%"
      justifyContent="space-between"
      rounded="14px"
      alignItems="center"
      gap={3}
      wrap={{ base: "wrap", lg: "nowrap" }}
      className="iqbit-card"
    >
      <Box flexGrow={1} minW={0}>
        {title && (
          <Heading wordBreak="break-word" size="sm" mb={2}>
            {title}
          </Heading>
        )}
        {children}
      </Box>
      <Flex width={{ base: "100%", lg: "auto" }} flexShrink={0}>
        <ButtonGroup isAttached width={{ base: "100%", lg: "auto" }}>
          <Button
            minW={28}
            isDisabled={isAdded || anySuccess || anyLoading}
            isLoading={isLoading || callbackLoading}
            colorScheme={isAdded ? "gray" : "blue"}
            variant={isAdded ? "outline" : "solid"}
            width={{ base: "100%", lg: "auto" }}
            onClick={() => {
              if (magnetURL) mutate(magnetURL);
              else if (onSelect) callbackMutation("qbit");
            }}
            leftIcon={isAdded || anySuccess ? <IoCheckmark /> : undefined}
          >
            {isAdded ? "Added" : anySuccess ? "Sent" : "Download"}
          </Button>

          {(sonarrUrl || radarrUrl) && (
            <Menu>
              <MenuButton
                as={Button}
                aria-label="Send to other app"
                colorScheme="blue"
                isDisabled={isAdded || anySuccess || anyLoading}
                px={2}
                borderLeft="1px solid"
                borderColor="rgba(255,255,255,0.28)"
              >
                <IoChevronDown />
              </MenuButton>
              <MenuList
                bg={menuBg}
                color={menuText}
                borderColor={borderColor}
                borderRadius="12px"
              >
                {sonarrUrl && (
                  <MenuItem
                    bg="transparent"
                    icon={<IoTvOutline />}
                    onClick={() => {
                      if (magnetURL) mutateSonarr(magnetURL);
                      else if (onSelect) callbackMutation("sonarr");
                    }}
                  >
                    Send to Sonarr
                  </MenuItem>
                )}
                {radarrUrl && (
                  <MenuItem
                    bg="transparent"
                    icon={<IoFilmOutline />}
                    onClick={() => {
                      if (magnetURL) mutateRadarr(magnetURL);
                      else if (onSelect) callbackMutation("radarr");
                    }}
                  >
                    Send to Radarr
                  </MenuItem>
                )}
              </MenuList>
            </Menu>
          )}
        </ButtonGroup>
      </Flex>
    </Flex>
  );
};

export default TorrentDownloadBox;
