import React from "react";
import { Box, Link, Text } from "@chakra-ui/react";
import SettingsBox from "./SettingsBox";
import SettingsSwitch from "./Inputs/SettingsSwitch";
import { IoOpenOutline } from "react-icons/io5";

export interface RequestMoreSettingsProps {}

const RequestMoreSettings = (_props: RequestMoreSettingsProps) => {
  return (
    <SettingsBox title="Need more qBittorrent options?">
      <Text fontSize="sm">
        Some specialized desktop preferences are not exposed here yet. You can temporarily disable the custom WebUI below to return to the built-in qBittorrent interface.
      </Text>
      <SettingsSwitch
        label="Use Custom WebUI"
        settingKey="alternative_webui_enabled"
      />
      <Box fontSize="sm">
        <Text mb={1}>
          You can also open an issue to request additional settings.
        </Text>
        <Link
          textDecoration="underline"
          href="https://github.com/ntoporcov/iQbit/issues"
          target="_blank"
          rel="noreferrer"
          color="blue.500"
        >
          GitHub Issues <IoOpenOutline style={{ display: "inline" }} />
        </Link>
      </Box>
    </SettingsBox>
  );
};

export default RequestMoreSettings;
