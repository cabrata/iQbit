import React, { useState } from "react";
import PageHeader from "../components/PageHeader";
import {
  Alert,
  AlertIcon,
  Badge,
  Box,
  Button,
  Flex,
  FormControl,
  FormHelperText,
  FormLabel,
  Heading,
  IconButton,
  Image,
  Input,
  Spinner,
  Text,
  useColorModeValue,
  useDisclosure,
  UseDisclosureReturn,
  useToast,
  VStack,
} from "@chakra-ui/react";
import { useMutation, useQuery, useQueryClient } from "react-query";
import { TorrClient } from "../utils/TorrClient";
import IosActionSheet from "../components/ios/IosActionSheet";
import { TorrPlugin, TorrPublicPlugin } from "../types";
import {
  IoConstructOutline,
  IoEllipsisVertical,
  IoOpenOutline,
  IoPersonOutline,
} from "react-icons/io5";
import IosBottomSheet from "../components/ios/IosBottomSheet";
import axios from "axios";
import { StatWithIcon } from "../components/StatWithIcon";

export const SearchPluginsPageQuery = "getPlugins";

const SearchPlugin = ({ plugin }: { plugin: TorrPlugin }) => {
  const pluginOptionsDisclosure = useDisclosure();
  const deleteDisclosure = useDisclosure();
  const queryClient = useQueryClient();
  const toast = useToast();

  const surfaceBg = useColorModeValue("#FFFFFF", "#1C1C1E");
  const borderColor = useColorModeValue(
    "rgba(60, 60, 67, 0.14)",
    "rgba(255, 255, 255, 0.12)"
  );
  const mutedColor = useColorModeValue("#5B616E", "#A1A7B3");

  const { mutate: toggleEnable } = useMutation(
    ["enablePluginToggle", plugin.name],
    () => TorrClient.togglePluginEnabled(plugin.name, !plugin.enabled),
    {
      onSuccess: () => {
        toast({
          title: `${plugin.fullName} ${plugin.enabled ? "disabled" : "enabled"}`,
          status: "success",
          duration: 1800,
        });
        setTimeout(() => queryClient.invalidateQueries(SearchPluginsPageQuery), 350);
      },
      onError: (err: any) => {
        toast({ title: "Toggle failed", description: err?.message, status: "error" });
      },
    }
  );

  const { mutate: uninstall } = useMutation(
    ["uninstallPlugin", plugin.name],
    () => TorrClient.uninstallPlugin(plugin.name),
    {
      onSuccess: () => {
        toast({ title: `${plugin.fullName} uninstalled`, status: "success", duration: 1800 });
        setTimeout(() => queryClient.invalidateQueries(SearchPluginsPageQuery), 350);
      },
      onError: (err: any) => {
        toast({ title: "Uninstall failed", description: err?.message, status: "error" });
      },
    }
  );

  return (
    <Box
      bg={surfaceBg}
      border="1px solid"
      borderColor={borderColor}
      p={4}
      borderRadius="16px"
      w="100%"
    >
      <Flex justifyContent="space-between" alignItems="center" gap={3}>
        <Box minW={0} flex={1}>
          <Flex alignItems="center" gap={2} flexWrap="wrap" mb={1}>
            <Heading size="sm">{plugin.fullName}</Heading>
            <Badge
              colorScheme={plugin.enabled ? "green" : "gray"}
              borderRadius="6px"
              fontSize="10px"
            >
              {plugin.enabled ? "Enabled" : "Disabled"}
            </Badge>
          </Flex>
          <Text fontSize="xs" color={mutedColor}>
            Version {plugin.version}
          </Text>
          {plugin.url && (
            <Text fontSize="xs" color={mutedColor} wordBreak="break-all">
              {plugin.url}
            </Text>
          )}
        </Box>

        <Flex flexShrink={0}>
          <IosActionSheet
            disclosure={deleteDisclosure}
            options={[
              { label: "Confirm Uninstall", onClick: () => uninstall(), danger: true },
            ]}
          />
          <IosActionSheet
            trigger={
              <IconButton
                aria-label={`Plugin options for ${plugin.fullName}`}
                icon={<IoEllipsisVertical size={18} />}
                variant="ghost"
                onClick={pluginOptionsDisclosure.onToggle}
              />
            }
            disclosure={pluginOptionsDisclosure}
            options={[
              {
                label: `${plugin.enabled ? "Disable" : "Enable"} Plugin`,
                onClick: () => toggleEnable(),
              },
              {
                label: "Uninstall Plugin",
                onClick: deleteDisclosure.onOpen,
                danger: true,
                dividerBefore: true,
              },
            ]}
          />
        </Flex>
      </Flex>
    </Box>
  );
};

const PublicPlugin = ({
  plugin,
  onSuccess,
  isInstalled,
}: {
  plugin: TorrPublicPlugin;
  onSuccess: (path: string) => void;
  isInstalled?: boolean;
}) => {
  const queryClient = useQueryClient();
  const mutedColor = useColorModeValue("#5B616E", "#A1A7B3");
  const borderColor = useColorModeValue(
    "rgba(60, 60, 67, 0.14)",
    "rgba(255, 255, 255, 0.12)"
  );

  const { mutate: addPlugin, isLoading: addLoading } = useMutation(
    (path: string) => TorrClient.installPlugin(path),
    {
      onSuccess: (_res, path) => {
        onSuccess(path);
        return queryClient.invalidateQueries(SearchPluginsPageQuery);
      },
    }
  );

  return (
    <Box p={4} borderColor={borderColor} borderWidth={1} rounded="14px">
      <Flex gap={2} alignItems="center" mb={1}>
        {plugin.img && (
          <Image src={plugin.img} alt={plugin.name} w="20px" h="20px" borderRadius="4px" />
        )}
        <Heading size="sm">{plugin.name}</Heading>
      </Flex>

      <Flex columnGap={3} rowGap={1} color={mutedColor} flexWrap="wrap" fontSize="xs">
        {plugin.authors && plugin.authors.length > 0 && (
          <StatWithIcon icon={<IoPersonOutline />} label={plugin.authors.join(", ")} />
        )}
        {plugin.lastUpdated && (
          <StatWithIcon icon={<IoConstructOutline />} label={plugin.lastUpdated} />
        )}
        {plugin.version && <Text as="span">v{plugin.version}</Text>}
      </Flex>

      {plugin.comments && (
        <Text fontSize="xs" color={mutedColor} mt={2}>
          {plugin.comments}
        </Text>
      )}

      <Flex gap={2} mt={3} flexWrap="wrap">
        <Button
          flex={1}
          isDisabled={addLoading || isInstalled || !plugin.link}
          isLoading={addLoading}
          variant={isInstalled ? "outline" : "solid"}
          colorScheme="blue"
          size="sm"
          onClick={() => {
            if (!plugin.link) return;
            addPlugin(plugin.link);
          }}
        >
          {isInstalled ? "Installed" : "Add Plugin"}
        </Button>

        {plugin.readme && (
          <Button
            as="a"
            href={plugin.readme}
            target="_blank"
            rel="noreferrer"
            variant="ghost"
            colorScheme="blue"
            size="sm"
            rightIcon={<IoOpenOutline size={14} />}
          >
            README
          </Button>
        )}
      </Flex>
    </Box>
  );
};

export function MobileSettingsAddButton(props: {
  addPluginDisclosure: UseDisclosureReturn;
  onClick?: () => void;
}) {
  return (
    <Button
      size="sm"
      colorScheme="blue"
      onClick={() => {
        props.onClick?.();
        props.addPluginDisclosure.onToggle();
      }}
    >
      Add
    </Button>
  );
}

export interface SearchPluginsPageProps {
  embedded?: boolean;
}

const SearchPluginsPage = ({ embedded = false }: SearchPluginsPageProps) => {
  const { data, isLoading, isError, refetch } = useQuery(
    SearchPluginsPageQuery,
    TorrClient.getInstalledPlugins
  );
  const toast = useToast();

  const surfaceBg = useColorModeValue("#FFFFFF", "#1C1C1E");
  const borderColor = useColorModeValue(
    "rgba(60, 60, 67, 0.14)",
    "rgba(255, 255, 255, 0.12)"
  );
  const mutedColor = useColorModeValue("#5B616E", "#A1A7B3");

  const [pluginLocation, setPluginLocation] = useState("");
  const [added, setAdded] = useState<string[]>([]);

  const { data: publicPlugins, isLoading: pubLoading } = useQuery(
    "getPublicPlugins",
    async () => {
      const { data: res } = await axios.get<TorrPublicPlugin[]>(
        "https://iqbit.app/api/plugins"
      );
      return res;
    }
  );

  const { mutate: addPlugin, isLoading: addLoading } = useMutation(
    () => TorrClient.installPlugin(pluginLocation.trim()),
    {
      onSuccess: () => {
        setAdded((curr) => [...curr, pluginLocation.trim()]);
        setPluginLocation("");
        toast({ title: "Plugin installation requested", status: "success", duration: 2000 });
        return refetch();
      },
      onError: (err: any) => {
        toast({ title: "Install failed", description: err?.message, status: "error" });
      },
    }
  );

  const addPluginDisclosure = useDisclosure();
  const publicPluginsDisclosure = useDisclosure();

  return (
    <Box>
      {!embedded ? (
        <PageHeader
          title="Search Plugins"
          subtitle="Manage qBittorrent Python search engines"
          buttonLabel="Add Plugin"
          onAddButtonClick={addPluginDisclosure.onToggle}
        />
      ) : (
        <Flex justifyContent="flex-end" mb={3}>
          <Button size="sm" colorScheme="blue" onClick={addPluginDisclosure.onToggle}>
            Add Plugin
          </Button>
        </Flex>
      )}

      {isLoading && (
        <Flex py={10} justifyContent="center" gap={2}>
          <Spinner size="sm" color="blue.500" />
          <Text fontSize="sm" color={mutedColor}>Loading installed plugins...</Text>
        </Flex>
      )}

      {isError && (
        <Alert status="error" borderRadius="14px" mb={4}>
          <AlertIcon />
          <Text fontSize="sm" flex={1}>Failed to load installed plugins.</Text>
          <Button size="sm" onClick={() => refetch()}>Retry</Button>
        </Alert>
      )}

      {!isLoading && !isError && (!data || data.length === 0) && (
        <Box
          bg={surfaceBg}
          border="1px solid"
          borderColor={borderColor}
          borderRadius="16px"
          p={8}
          textAlign="center"
        >
          <Heading size="sm" mb={1}>No search plugins installed</Heading>
          <Text fontSize="sm" color={mutedColor} mb={4}>
            Install a plugin by URL/path or browse public qBittorrent plugins.
          </Text>
          <Flex gap={3} justifyContent="center" flexWrap="wrap">
            <Button colorScheme="blue" onClick={addPluginDisclosure.onOpen}>
              Add Plugin
            </Button>
            <Button variant="outline" onClick={publicPluginsDisclosure.onOpen}>
              Browse Public Plugins
            </Button>
          </Flex>
        </Box>
      )}

      <VStack spacing={3} w="100%" align="stretch">
        {data?.map((plugin) => (
          <SearchPlugin key={plugin.name || plugin.fullName} plugin={plugin} />
        ))}
      </VStack>

      <IosBottomSheet title="Add Plugin" disclosure={addPluginDisclosure}>
        <VStack spacing={4} align="stretch">
          <FormControl>
            <FormLabel fontSize="sm">Plugin Location</FormLabel>
            <Input
              placeholder="https://example.com/plugin.py"
              value={pluginLocation}
              onChange={(e) => setPluginLocation(e.target.value)}
            />
            <FormHelperText fontSize="xs">Local file path or HTTPS URL</FormHelperText>
          </FormControl>
          <Button
            colorScheme="blue"
            w="100%"
            onClick={() => addPlugin()}
            isLoading={addLoading}
            isDisabled={addLoading || !pluginLocation.trim()}
          >
            Add Plugin
          </Button>
          <Button
            colorScheme="blue"
            w="100%"
            variant="ghost"
            onClick={() => {
              addPluginDisclosure.onClose();
              publicPluginsDisclosure.onOpen();
            }}
          >
            View Public Plugins
          </Button>
        </VStack>
      </IosBottomSheet>

      <IosBottomSheet
        title="qBittorrent Public Plugins"
        disclosure={publicPluginsDisclosure}
        modalProps={{ size: "2xl" }}
      >
        <Text fontSize="xs" color={mutedColor} mb={4}>
          Plugins flagged with warnings in the upstream repository may cause slowdowns or stop other plugins from returning results.
        </Text>
        {pubLoading && (
          <Flex py={6} justifyContent="center" gap={2}>
            <Spinner size="sm" />
            <Text fontSize="sm">Loading catalog...</Text>
          </Flex>
        )}
        <VStack spacing={3} align="stretch">
          {publicPlugins?.map((plugin, key) => (
            <PublicPlugin
              key={`${plugin.name}-${key}`}
              plugin={plugin}
              onSuccess={(path) => setAdded((curr) => [...curr, path])}
              isInstalled={added.some((inst) => inst === plugin.link)}
            />
          ))}
        </VStack>
      </IosBottomSheet>
    </Box>
  );
};

export default SearchPluginsPage;
