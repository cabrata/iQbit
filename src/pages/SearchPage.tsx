import { useEffect, useState } from "react";
import PageHeader from "../components/PageHeader";
import TPBSearch from "../searchAPIs/tpb";
import {
  Box,
  Button,
  ButtonProps,
  Flex,
  Heading,
  Text,
  useColorModeValue,
} from "@chakra-ui/react";
import YTSSearch from "../searchAPIs/yts";
import { useLocation } from "react-router-dom";
import { useFilterState } from "../components/Filters";
import YtsLogo from "../images/ytsLogo";
import TpbLogo from "../images/TpbLogo";
import { useQuery } from "react-query";
import { TorrClient } from "../utils/TorrClient";
import QbitLogo from "../images/qbitLogo";
import { SearchPluginsPageQuery } from "./SearchPluginsPage";
import PluginSearch from "../searchAPIs/PluginSearch";

export type ProviderKeys = "YTS" | "TPB" | "plugin";

export type Provider = {
  logo: any;
  name: string;
  categories: string[];
  experimental?: boolean;
};

export const providers: { [i in ProviderKeys]: Provider } = {
  YTS: {
    logo: <YtsLogo />,
    name: "YTS",
    categories: ["Movies"],
  },
  plugin: {
    logo: <QbitLogo />,
    name: "Plugins",
    categories: ["all"],
    experimental: true,
  },
  TPB: {
    logo: <TpbLogo />,
    name: "PirateBay",
    categories: ["Video", "Audio", "Applications", "Games", "Other"],
  },
};

const ProviderButton = ({
  isSelected,
  small,
  experimental,
  children,
  ...props
}: ButtonProps & {
  isSelected: boolean;
  small?: boolean;
  experimental?: boolean;
}) => {
  const bg = useColorModeValue("#FFFFFF", "#1C1C1E");
  const borderColor = useColorModeValue(
    "rgba(60, 60, 67, 0.14)",
    "rgba(255, 255, 255, 0.14)"
  );

  return (
    <Button
      overflow="hidden"
      position="relative"
      bg={bg}
      variant="ghost"
      py={small ? 2 : 3}
      px={4}
      minH={small ? "40px" : "56px"}
      border="2px solid"
      borderColor={isSelected ? "blue.500" : borderColor}
      borderRadius="12px"
      _hover={{ borderColor: "blue.500" }}
      flexShrink={0}
      {...props}
    >
      {children}
      {experimental && (
        <Text
          as="span"
          w="100%"
          fontSize="10px"
          fontWeight={700}
          position="absolute"
          bottom={0}
          left={0}
          bg="blue.500"
          color="white"
          lineHeight="1.3"
        >
          Beta
        </Text>
      )}
    </Button>
  );
};

const SearchPage = () => {
  const location = useLocation();
  const mutedColor = useColorModeValue("#5B616E", "#A1A7B3");

  const [selectedProvider, setSelectedProvider] = useState<ProviderKeys>(
    (location?.state as any)?.provider || "YTS"
  );
  const [selectedCategory, setSelectedCategory] = useState(0);

  const searchState = useState(
    ((location?.state as any)?.query as string) || ""
  );

  const { data: plugins, isLoading: pluginsLoading } = useQuery(
    SearchPluginsPageQuery,
    TorrClient.getInstalledPlugins
  );

  const { data: torrents } = useQuery("searchTorrents", () =>
    TorrClient.getTorrents()
  );

  const existingTorrentHashes = (torrents || [])
    .map((torrent) => torrent.hash?.toLowerCase())
    .filter(Boolean) as string[];

  useEffect(() => {
    if (selectedCategory >= providers[selectedProvider].categories.length) {
      setSelectedCategory(0);
    }
  }, [selectedCategory, selectedProvider]);

  const filterState = useFilterState();

  return (
    <Box w="100%" minW={0}>
      <PageHeader
        title="Search"
        subtitle="Ensure downloads comply with local copyright laws"
      />

      <Heading as="h2" size="xs" color={mutedColor} mb={2.5}>
        Search Provider
      </Heading>
      <Flex
        mb={3}
        gap={2.5}
        overflowX="auto"
        pb={1}
        className="no-scrollbar"
      >
        {Object.entries(providers)
          .filter((provider) =>
            provider[1].name === "Plugins" ? Boolean(plugins?.length) : true
          )
          .map(([key, value]) => (
            <ProviderButton
              key={key}
              isSelected={key === selectedProvider && !pluginsLoading}
              onClick={() => setSelectedProvider(key as ProviderKeys)}
              experimental={value.experimental}
              aria-label={`Use ${value.name} search provider`}
            >
              {value.logo}
            </ProviderButton>
          ))}
      </Flex>

      {providers[selectedProvider].categories.length > 1 && (
        <Flex
          gap={2}
          overflowX="auto"
          pb={1}
          mb={3}
          className="no-scrollbar"
        >
          {providers[selectedProvider].categories.map((item, key) => (
            <ProviderButton
              key={item}
              isSelected={key === selectedCategory}
              onClick={() => setSelectedCategory(key)}
              small
            >
              {item}
            </ProviderButton>
          ))}
        </Flex>
      )}

      <Box mt={3}>
        {selectedProvider === "YTS" && (
          <YTSSearch
            category={providers[selectedProvider].categories[selectedCategory]}
            searchState={searchState}
            filterState={filterState}
            existingTorrentHashes={existingTorrentHashes}
          />
        )}
        {selectedProvider === "TPB" && (
          <TPBSearch
            category={providers[selectedProvider].categories[selectedCategory]}
            searchState={searchState}
            filterState={filterState}
            existingTorrentHashes={existingTorrentHashes}
          />
        )}
        {selectedProvider === "plugin" && (
          <PluginSearch
            category={
              providers[selectedProvider].categories?.[selectedCategory] || ""
            }
            searchState={searchState}
            filterState={filterState}
            existingTorrentHashes={existingTorrentHashes}
          />
        )}
      </Box>
    </Box>
  );
};

export default SearchPage;
