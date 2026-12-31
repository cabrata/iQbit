import React, { ReactElement, useState } from "react";
import {
  IoAddCircle,
  IoAlbums,
  IoChatbubble,
  IoChevronForward,
  IoCog,
  IoColorPalette,
  IoDownload,
  IoExtensionPuzzle,
  IoGitCompare,
  IoLink,
  IoLogoRss,
  IoNewspaper,
  IoPhonePortrait,
  IoPricetags,
  IoSpeedometer,
} from "react-icons/io5";
import {
  Box,
  Button,
  Divider,
  Flex,
  Heading,
  SimpleGrid,
  Text,
  useColorModeValue,
} from "@chakra-ui/react";
import WebUIPage from "../components/settings/WebUI/WebUIPage";
import { SettingsProvider } from "../components/settings/useSettings";
import DownloadsPage from "../components/settings/Downloads/DownloadsPage";
import SaveAndResetButtons from "../components/settings/SaveAndResetButtons";
import ConnectionPage from "../components/settings/Connection/ConnectionPage";
import SpeedPage from "../components/settings/Speed/SpeedPage";
import BitTorrentPage from "../components/settings/BitTorrent/BitTorrentPage";
import RssSettingsPage from "../components/settings/RSS/RssSettingsPage";
import AdvancedSettingsPage from "../components/settings/Advanced/AdvancedSettingsPage";
import AppearancePage from "../components/settings/Appearance/AppearancePage";
import { logout } from "../components/Auth";
import AllAnnouncementsPage from "../components/settings/AllAnnouncements";
import SearchPluginsPage from "./SearchPluginsPage";
import CategoriesPage from "./CategoriesPage";
import TabSelectorPage from "./TabSelectorPage";
import IntegrationsPage from "./IntegrationsPage";
import TorrentCreatorPage from "./TorrentCreatorPage";
import LogsPage from "./LogsPage";
import PageHeader from "../components/PageHeader";
import { useIsLargeScreen } from "../utils/screenSize";

export interface SettingsPageProps {}

type SettingsGroup = "iQbit & Tools" | "qBittorrent Settings";

type SettingsPageObject = {
  icon: ReactElement;
  component: ReactElement;
  color: string;
  group: SettingsGroup;
  description: string;
  mobileOnly?: boolean;
};

const iconSize = 20;

const SettingsPages: { [name: string]: SettingsPageObject } = {
  Appearance: {
    icon: <IoColorPalette size={iconSize} />,
    component: <AppearancePage />,
    color: "#007AFF",
    group: "iQbit & Tools",
    description: "Theme, Liquid Glass mode, motion, and text scale",
  },
  Download: {
    icon: <IoDownload size={iconSize} />,
    component: <DownloadsPage />,
    color: "#098AC3",
    group: "qBittorrent Settings",
    description: "Default paths, content layout, and TMM",
  },
  Connection: {
    icon: <IoLink size={iconSize} />,
    component: <ConnectionPage />,
    color: "#5856D6",
    group: "qBittorrent Settings",
    description: "Ports, limits, proxy server, and IP filtering",
  },
  Speed: {
    icon: <IoSpeedometer size={iconSize} />,
    component: <SpeedPage />,
    color: "#1F8A42",
    group: "qBittorrent Settings",
    description: "Global and scheduled alternative rate limits",
  },
  BitTorrent: {
    icon: <IoGitCompare size={iconSize} />,
    component: <BitTorrentPage />,
    color: "#007AFF",
    group: "qBittorrent Settings",
    description: "DHT, PeX, encryption, queueing, and seeding",
  },
  RSS: {
    icon: <IoLogoRss size={iconSize} />,
    component: <RssSettingsPage />,
    color: "#C26A00",
    group: "qBittorrent Settings",
    description: "Feed polling and auto-download rules",
  },
  "Web UI": {
    icon: <IoAlbums size={iconSize} />,
    component: <WebUIPage />,
    color: "#C2185B",
    group: "qBittorrent Settings",
    description: "Auth, HTTPS, CSRF, reverse proxy, and language",
  },
  Advanced: {
    icon: <IoCog size={iconSize} />,
    component: <AdvancedSettingsPage />,
    color: "#545458",
    group: "qBittorrent Settings",
    description: "Network bindings, disk I/O, and trackers",
  },
  Integrations: {
    icon: <IoExtensionPuzzle size={iconSize} />,
    component: <IntegrationsPage />,
    color: "#5856D6",
    group: "iQbit & Tools",
    description: "Sonarr and Radarr API connections",
  },
  "Mobile Bottom Tabs": {
    icon: <IoPhonePortrait size={iconSize} />,
    component: <TabSelectorPage />,
    color: "#0F766E",
    group: "iQbit & Tools",
    description: "Customize mobile floating bar slots",
  },
  "Torrent Creator": {
    icon: <IoAddCircle size={iconSize} />,
    component: <TorrentCreatorPage embedded />,
    color: "#007AFF",
    group: "iQbit & Tools",
    description: "Build .torrent files from host or local files",
    mobileOnly: true,
  },
  "Categories & Tags": {
    icon: <IoPricetags size={iconSize} />,
    component: <CategoriesPage embedded />,
    color: "#B42318",
    group: "iQbit & Tools",
    description: "Manage torrent categories and tags",
    mobileOnly: true,
  },
  "Search Plugins": {
    icon: <IoExtensionPuzzle size={iconSize} />,
    component: <SearchPluginsPage embedded />,
    color: "#C26A00",
    group: "iQbit & Tools",
    description: "Install and toggle qBittorrent search plugins",
    mobileOnly: true,
  },
  "Execution Logs": {
    icon: <IoNewspaper size={iconSize} />,
    component: <LogsPage embedded />,
    color: "#3A3A3C",
    group: "iQbit & Tools",
    description: "View daemon and peer logs",
    mobileOnly: true,
  },
  "iQbit Updates": {
    icon: <IoChatbubble size={iconSize} />,
    component: <AllAnnouncementsPage />,
    color: "#0062CC",
    group: "iQbit & Tools",
    description: "Release notes and announcements",
  },
};

const GROUPS: SettingsGroup[] = ["iQbit & Tools", "qBittorrent Settings"];

const SettingsPage = () => {
  const isLarge = useIsLargeScreen();
  const [page, setPage] = useState<string | undefined>();
  const cardBg = useColorModeValue("#FFFFFF", "#1C1C1E");
  const borderColor = useColorModeValue(
    "rgba(60, 60, 67, 0.14)",
    "rgba(255, 255, 255, 0.12)"
  );
  const mutedColor = useColorModeValue("#4B5563", "#A1A7B3");
  const hoverBg = useColorModeValue(
    "rgba(0, 122, 255, 0.05)",
    "rgba(255, 255, 255, 0.05)"
  );

  const visibleEntries = Object.entries(SettingsPages).filter(
    ([, meta]) => !(isLarge && meta.mobileOnly)
  );

  return (
    <SettingsProvider>
      <PageHeader
        title={page || "Settings"}
        subtitle={
          page
            ? SettingsPages[page].description
            : "Configure qBittorrent behavior, appearance, and tools"
        }
        onBackButtonPress={page ? () => setPage(undefined) : undefined}
      />

      <Flex flexDirection="column" gap={4} w="100%">
        {page ? (
          <Box key={page} w="100%" className="iqbit-tab-enter">
            {SettingsPages[page].component}
          </Box>
        ) : isLarge ? (
          <Flex flexDirection="column" gap={6}>
            {GROUPS.map((group) => {
              const items = visibleEntries.filter(
                ([, meta]) => meta.group === group
              );
              return (
                <Box key={group}>
                  <Heading as="h2" size="sm" color={mutedColor} mb={3}>
                    {group}
                  </Heading>
                  <SimpleGrid columns={{ md: 2, xl: 3 }} spacing={3}>
                    {items.map(([pageName, meta]) => (
                      <Flex
                        key={pageName}
                        as="button"
                        type="button"
                        textAlign="left"
                        bg={cardBg}
                        border="1px solid"
                        borderColor={borderColor}
                        borderRadius="16px"
                        p={4}
                        alignItems="center"
                        gap={3.5}
                        className="iqbit-card"
                        _hover={{ bg: hoverBg, borderColor: "blue.500" }}
                        onClick={() => setPage(pageName)}
                      >
                        <Flex
                          w="40px"
                          h="40px"
                          borderRadius="10px"
                          bg={meta.color}
                          color="white"
                          alignItems="center"
                          justifyContent="center"
                          flexShrink={0}
                          aria-hidden="true"
                        >
                          {meta.icon}
                        </Flex>
                        <Box minW={0} flex={1}>
                          <Text fontSize="sm" fontWeight={600} noOfLines={1}>
                            {pageName}
                          </Text>
                          <Text fontSize="xs" color={mutedColor} noOfLines={1}>
                            {meta.description}
                          </Text>
                        </Box>
                      </Flex>
                    ))}
                  </SimpleGrid>
                </Box>
              );
            })}
          </Flex>
        ) : (
          <Flex flexDirection="column" gap={5}>
            {GROUPS.map((group) => {
              const items = visibleEntries.filter(
                ([, meta]) => meta.group === group
              );
              if (items.length === 0) return null;
              return (
                <Box key={group}>
                  <Heading as="h2" size="sm" color={mutedColor} mb={2.5} px={1}>
                    {group}
                  </Heading>
                  <Box
                    bg={cardBg}
                    border="1px solid"
                    borderColor={borderColor}
                    borderRadius="16px"
                    overflow="hidden"
                  >
                    {items.map(([pageName, meta], idx) => (
                      <React.Fragment key={pageName}>
                        {idx > 0 && <Divider borderColor={borderColor} />}
                        <Button
                          variant="ghost"
                          justifyContent="space-between"
                          w="100%"
                          minH="58px"
                          px={4}
                          py={3}
                          borderRadius={0}
                          _hover={{ bg: hoverBg }}
                          onClick={() => setPage(pageName)}
                        >
                          <Flex as="span" alignItems="center" gap={3} minW={0}>
                            <Flex
                              as="span"
                              w="34px"
                              h="34px"
                              borderRadius="9px"
                              bg={meta.color}
                              color="white"
                              alignItems="center"
                              justifyContent="center"
                              flexShrink={0}
                              aria-hidden="true"
                            >
                              {meta.icon}
                            </Flex>
                            <Text
                              as="span"
                              fontSize="sm"
                              fontWeight={600}
                              noOfLines={1}
                            >
                              {pageName}
                            </Text>
                          </Flex>
                          <IoChevronForward aria-hidden="true" />
                        </Button>
                      </React.Fragment>
                    ))}
                  </Box>
                </Box>
              );
            })}
            <Button
              w="100%"
              minH="44px"
              colorScheme="red"
              variant="outline"
              onClick={logout}
            >
              Log Out
            </Button>
          </Flex>
        )}

        <SaveAndResetButtons />
      </Flex>
    </SettingsProvider>
  );
};

export default SettingsPage;
