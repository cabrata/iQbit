import React, { ReactElement, ReactNode } from "react";
import Home from "./pages/Home";
import {
  IoAddCircle,
  IoAddCircleOutline,
  IoCog,
  IoCogOutline,
  IoDownload,
  IoDownloadOutline,
  IoExtensionPuzzle,
  IoExtensionPuzzleOutline,
  IoLogoRss,
  IoNewspaper,
  IoNewspaperOutline,
  IoPricetags,
  IoPricetagsOutline,
  IoSearch,
  IoSearchOutline,
  IoText,
  IoTextOutline,
  IoTrendingUp,
  IoTrendingUpOutline,
} from "react-icons/io5";
import SearchPage from "./pages/SearchPage";
import CategoriesPage from "./pages/CategoriesPage";
import SettingsPage from "./pages/SettingsPage";
import SearchPluginsPage from "./pages/SearchPluginsPage";
import TrendingPage from "./pages/TrendingPage";
import FontSizeSelection from "./pages/FontSizeSelection";
import TabSelectorPage from "./pages/TabSelectorPage";
import TorrentCreatorPage from "./pages/TorrentCreatorPage";
import RssPage from "./pages/RssPage";
import LogsPage from "./pages/LogsPage";
import IntegrationsPage from "./pages/IntegrationsPage";

export type PageNames =
  | "sideNav"
  | "bottomNav"
  | "sideNavBottom"
  | "mobileSettingsList"
  | "tabSelector";

export type NavGroup = "Torrents" | "Discover" | "System";

export type PageLabels =
  | "Downloads"
  | "Torrent Creator"
  | "Categories & Tags"
  | "RSS Feeds"
  | "Search"
  | "Trending"
  | "Search Plugins"
  | "Logs"
  | "Font Size"
  | "Settings"
  | "Tab Selector"
  | "Integrations";

export type PageObject = {
  url: string;
  label: PageLabels;
  shortLabel?: string;
  component: ReactNode;
  group?: NavGroup;
  Icon: {
    active: (props: any) => ReactElement;
    inactive: (props: any) => ReactElement;
  };
  visibleOn: PageNames[];
  layout?: (props: any) => ReactNode;
};

export const Pages: PageObject[] = [
  {
    label: "Downloads",
    shortLabel: "Downloads",
    url: "/",
    group: "Torrents",
    component: <Home />,
    Icon: {
      active: (props) => <IoDownload {...props} />,
      inactive: (props) => <IoDownloadOutline {...props} />,
    },
    visibleOn: ["bottomNav", "sideNav"],
  },
  {
    label: "Torrent Creator",
    shortLabel: "Create",
    url: "/create",
    group: "Torrents",
    component: <TorrentCreatorPage />,
    Icon: {
      active: (props) => <IoAddCircle {...props} />,
      inactive: (props) => <IoAddCircleOutline {...props} />,
    },
    visibleOn: ["sideNav", "tabSelector", "mobileSettingsList"],
  },
  {
    label: "Categories & Tags",
    shortLabel: "Labels",
    url: "/categories",
    group: "Torrents",
    component: <CategoriesPage />,
    Icon: {
      active: (props) => <IoPricetags {...props} />,
      inactive: (props) => <IoPricetagsOutline {...props} />,
    },
    visibleOn: ["sideNav", "mobileSettingsList", "tabSelector"],
  },
  {
    label: "RSS Feeds",
    shortLabel: "RSS",
    url: "/rss",
    group: "Torrents",
    component: <RssPage />,
    Icon: {
      active: (props) => <IoLogoRss {...props} />,
      inactive: (props) => <IoLogoRss {...props} />,
    },
    visibleOn: ["sideNav", "tabSelector", "mobileSettingsList"],
  },
  {
    label: "Search",
    shortLabel: "Search",
    url: "/search",
    group: "Discover",
    component: <SearchPage />,
    Icon: {
      active: (props) => <IoSearch {...props} />,
      inactive: (props) => <IoSearchOutline {...props} />,
    },
    visibleOn: ["bottomNav", "sideNav", "tabSelector"],
  },
  {
    label: "Search",
    url: "/search/:query",
    component: <SearchPage />,
    Icon: {
      active: (props) => <IoSearch {...props} />,
      inactive: (props) => <IoSearchOutline {...props} />,
    },
    visibleOn: [],
  },
  {
    label: "Trending",
    shortLabel: "Trending",
    url: "/trending",
    group: "Discover",
    component: <TrendingPage />,
    Icon: {
      active: (props) => <IoTrendingUp {...props} />,
      inactive: (props) => <IoTrendingUpOutline {...props} />,
    },
    visibleOn: ["bottomNav", "sideNav", "tabSelector"],
  },
  {
    label: "Search Plugins",
    shortLabel: "Plugins",
    url: "/plugins",
    group: "Discover",
    component: <SearchPluginsPage />,
    Icon: {
      active: (props) => <IoExtensionPuzzle {...props} />,
      inactive: (props) => <IoExtensionPuzzleOutline {...props} />,
    },
    visibleOn: ["sideNav", "mobileSettingsList"],
  },
  {
    label: "Logs",
    shortLabel: "Logs",
    url: "/logs",
    group: "System",
    component: <LogsPage />,
    Icon: {
      active: (props) => <IoNewspaper {...props} />,
      inactive: (props) => <IoNewspaperOutline {...props} />,
    },
    visibleOn: ["sideNavBottom", "mobileSettingsList"],
  },
  {
    label: "Settings",
    shortLabel: "Settings",
    url: "/settings",
    group: "System",
    component: <SettingsPage />,
    Icon: {
      active: (props) => <IoCog {...props} />,
      inactive: (props) => <IoCogOutline {...props} />,
    },
    visibleOn: ["bottomNav", "sideNavBottom"],
  },
  {
    label: "Font Size",
    url: "/font-size",
    component: <FontSizeSelection />,
    Icon: {
      active: (props) => <IoText {...props} />,
      inactive: (props) => <IoTextOutline {...props} />,
    },
    visibleOn: [],
  },
  {
    label: "Tab Selector",
    url: "/tab-selector",
    component: <TabSelectorPage />,
    Icon: {
      active: (props) => <IoExtensionPuzzle {...props} />,
      inactive: (props) => <IoExtensionPuzzleOutline {...props} />,
    },
    visibleOn: [],
  },
  {
    label: "Integrations",
    url: "/integrations",
    component: <IntegrationsPage />,
    Icon: {
      active: (props) => <IoExtensionPuzzle {...props} />,
      inactive: (props) => <IoExtensionPuzzleOutline {...props} />,
    },
    visibleOn: [],
  },
];
