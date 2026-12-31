import React from "react";
import { SimpleGrid } from "@chakra-ui/react";
import SettingsBox from "../SettingsBox";
import SettingsSwitch from "../Inputs/SettingsSwitch";
import SettingsTextInput from "../Inputs/SettingsTextInput";
import SettingsSelect, { SettingsSelectOption } from "../Inputs/SettingsSelect";
import {
  TorrSettingsUTPTCPMixedMode,
  TorrSettingsUploadChokingAlgo,
  TorrSettingsUploadSlotsBehavior,
} from "../../../types";

const AdvancedSettingsPage: React.FC = () => {
  const mixedModeOptions: SettingsSelectOption[] = [
    { label: "Prefer TCP", value: TorrSettingsUTPTCPMixedMode.preferTCP },
    { label: "Peer proportional", value: TorrSettingsUTPTCPMixedMode.peerProportional },
  ];

  const chokingOptions: SettingsSelectOption[] = [
    { label: "Round-robin", value: TorrSettingsUploadChokingAlgo.RoundRobin },
    { label: "Fastest upload", value: TorrSettingsUploadChokingAlgo.FastestUpload },
    { label: "Anti-leech", value: TorrSettingsUploadChokingAlgo.AntiLeech },
  ];

  const uploadSlotOptions: SettingsSelectOption[] = [
    { label: "Fixed slots", value: TorrSettingsUploadSlotsBehavior.FixedSlots },
    { label: "Upload rate based", value: TorrSettingsUploadSlotsBehavior.UplaodRateBased },
  ];

  return (
    <>
      <SettingsBox title="Networking">
        <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
          <SettingsTextInput
            label="Network interface"
            settingKey="current_network_interface"
            placeholder="Any interface"
          />
          <SettingsTextInput
            label="Optional IP address to bind to"
            settingKey="current_interface_address"
            placeholder="All addresses"
          />
          <SettingsTextInput
            label="Outgoing ports min (0 = disabled)"
            settingKey="outgoing_ports_min"
          />
          <SettingsTextInput
            label="Outgoing ports max (0 = disabled)"
            settingKey="outgoing_ports_max"
          />
          <SettingsTextInput
            label="IP address to report to trackers"
            settingKey="announce_ip"
          />
          <SettingsTextInput
            label="Socket backlog size"
            settingKey="socket_backlog_size"
          />
        </SimpleGrid>
        <SettingsSelect
          label="uTP-TCP mixed mode algorithm"
          settingKey="utp_tcp_mixed_mode"
          options={mixedModeOptions}
        />
        <SettingsSwitch
          label="Allow multiple connections from the same IP address"
          settingKey="enable_multi_connections_from_same_ip"
        />
        <SettingsSwitch
          label="Resolve peer countries (GeoIP)"
          settingKey="resolve_peer_countries"
        />
      </SettingsBox>

      <SettingsBox title="Disk & Performance">
        <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
          <SettingsTextInput
            label="Async I/O threads"
            settingKey="async_io_threads"
          />
          <SettingsTextInput
            label="File pool size"
            settingKey="file_pool_size"
          />
          <SettingsTextInput
            label="Checking memory usage"
            settingKey="checking_memory_use"
            rightAddon="MiB"
          />
          <SettingsTextInput
            label="Save resume data interval"
            settingKey="save_resume_data_interval"
            rightAddon="min"
          />
        </SimpleGrid>
        <SettingsSwitch
          label="Enable OS cache"
          settingKey="enable_os_cache"
        />
        <SettingsSwitch
          label="Coalesce reads & writes"
          settingKey="enable_coalesce_read_write"
        />
        <SettingsSwitch
          label="Use piece extent affinity"
          settingKey="enable_piece_extent_affinity"
        />
        <SettingsSwitch
          label="Enable upload suggestions"
          settingKey="enable_upload_suggestions"
        />
        <SettingsSelect
          label="Upload choking algorithm"
          settingKey="upload_choking_algorithm"
          options={chokingOptions}
        />
        <SettingsSelect
          label="Upload slots behavior"
          settingKey="upload_slots_behavior"
          options={uploadSlotOptions}
        />
      </SettingsBox>

      <SettingsBox title="Trackers & Embedded Tracker">
        <SettingsSwitch
          label="Always announce to all trackers in a tier"
          settingKey="announce_to_all_trackers"
        />
        <SettingsSwitch
          label="Always announce to all tiers"
          settingKey="announce_to_all_tiers"
        />
        <SettingsSwitch
          label="Recheck torrents on completion"
          settingKey="recheck_completed_torrents"
        />
        <SettingsTextInput
          label="Stop tracker timeout"
          settingKey="stop_tracker_timeout"
          rightAddon="sec"
        />
        <SettingsSwitch
          label="Enable embedded tracker"
          settingKey="enable_embedded_tracker"
        />
        <SettingsTextInput
          label="Embedded tracker port"
          settingKey="embedded_tracker_port"
        />
      </SettingsBox>
    </>
  );
};

export default AdvancedSettingsPage;
