import React from "react";
import { SimpleGrid } from "@chakra-ui/react";
import SettingsBox from "../SettingsBox";
import SettingsSwitch from "../Inputs/SettingsSwitch";
import SettingsSelect, { SettingsSelectOption } from "../Inputs/SettingsSelect";
import SettingsTextInput from "../Inputs/SettingsTextInput";
import SettingsTextArea from "../Inputs/SettingsTextArea";
import {
  TorSettingsEncryption,
  TorrSettingsMaxRatioAction,
} from "../../../types";

const BitTorrentPage: React.FC = () => {
  const encryptionOptions: SettingsSelectOption[] = [
    { label: "Allow encryption", value: TorSettingsEncryption.Prefer },
    { label: "Require encryption", value: TorSettingsEncryption.ForceOn },
    { label: "Disable encryption", value: TorSettingsEncryption.ForceOff },
  ];

  const ratioActionOptions: SettingsSelectOption[] = [
    { label: "Pause torrent", value: TorrSettingsMaxRatioAction.pause },
    { label: "Remove torrent", value: TorrSettingsMaxRatioAction.remove },
  ];

  return (
    <>
      <SettingsBox title="Privacy">
        <SettingsSwitch label="Enable DHT (decentralized network)" settingKey="dht" />
        <SettingsSwitch label="Enable Peer Exchange (PeX)" settingKey="pex" />
        <SettingsSwitch label="Enable Local Peer Discovery (LSD)" settingKey="lsd" />
        <SettingsSwitch label="Enable anonymous mode" settingKey="anonymous_mode" />
        <SettingsSelect
          label="Encryption mode"
          settingKey="encryption"
          options={encryptionOptions}
        />
      </SettingsBox>

      <SettingsBox title="Torrent Queueing">
        <SettingsSwitch label="Enable torrent queueing" settingKey="queueing_enabled" />
        <SimpleGrid columns={{ base: 1, md: 3 }} gap={4}>
          <SettingsTextInput
            label="Max active downloads"
            settingKey="max_active_downloads"
          />
          <SettingsTextInput
            label="Max active uploads"
            settingKey="max_active_uploads"
          />
          <SettingsTextInput
            label="Max active torrents"
            settingKey="max_active_torrents"
          />
        </SimpleGrid>
        <SettingsSwitch
          label="Do not count slow torrents in limits"
          settingKey="dont_count_slow_torrents"
        />
        <SimpleGrid columns={{ base: 1, md: 3 }} gap={4}>
          <SettingsTextInput
            label="Download rate threshold"
            settingKey="slow_torrent_dl_rate_threshold"
            rightAddon="KiB/s"
          />
          <SettingsTextInput
            label="Upload rate threshold"
            settingKey="slow_torrent_ul_rate_threshold"
            rightAddon="KiB/s"
          />
          <SettingsTextInput
            label="Torrent inactivity timer"
            settingKey="slow_torrent_inactive_timer"
            rightAddon="sec"
          />
        </SimpleGrid>
      </SettingsBox>

      <SettingsBox title="Seeding Limits">
        <SettingsSwitch
          label="When ratio reaches limit"
          settingKey="max_ratio_enabled"
        />
        <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
          <SettingsTextInput label="Max ratio" settingKey="max_ratio" />
          <SettingsSelect
            label="Then"
            settingKey="max_ratio_act"
            options={ratioActionOptions}
          />
        </SimpleGrid>
        <SettingsSwitch
          label="When seeding time reaches limit"
          settingKey="max_seeding_time_enabled"
        />
        <SettingsTextInput
          label="Max seeding time"
          settingKey="max_seeding_time"
          rightAddon="min"
        />
      </SettingsBox>

      <SettingsBox title="Automatically Add Trackers">
        <SettingsSwitch
          label="Automatically append these trackers to new downloads"
          settingKey="add_trackers_enabled"
        />
        <SettingsTextArea
          label="Trackers (one URL per line)"
          settingKey="add_trackers"
        />
      </SettingsBox>
    </>
  );
};

export default BitTorrentPage;
