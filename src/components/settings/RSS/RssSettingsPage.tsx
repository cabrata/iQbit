import React from "react";
import { SimpleGrid } from "@chakra-ui/react";
import SettingsBox from "../SettingsBox";
import SettingsSwitch from "../Inputs/SettingsSwitch";
import SettingsTextInput from "../Inputs/SettingsTextInput";
import SettingsTextArea from "../Inputs/SettingsTextArea";

const RssSettingsPage: React.FC = () => {
  return (
    <>
      <SettingsBox title="RSS Reader">
        <SettingsSwitch
          label="Enable fetching RSS feeds"
          settingKey="rss_processing_enabled"
        />
        <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
          <SettingsTextInput
            label="Feeds refresh interval"
            settingKey="rss_refresh_interval"
            rightAddon="min"
          />
          <SettingsTextInput
            label="Maximum number of articles per feed"
            settingKey="rss_max_articles_per_feed"
          />
        </SimpleGrid>
      </SettingsBox>

      <SettingsBox title="RSS Torrent Auto Downloader">
        <SettingsSwitch
          label="Enable auto downloading of RSS torrents"
          settingKey="rss_auto_downloading_enabled"
        />
        <SettingsSwitch
          label="Download REPACK/PROPER episodes"
          settingKey="rss_download_repack_proper_episodes"
        />
        <SettingsTextArea
          label="Smart episode filter"
          settingKey="rss_smart_episode_filters"
          helperText="One regular expression per line."
        />
      </SettingsBox>
    </>
  );
};

export default RssSettingsPage;
