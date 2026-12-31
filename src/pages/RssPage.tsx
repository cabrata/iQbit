import React, { useMemo, useState } from "react";
import {
  Alert,
  AlertDescription,
  AlertIcon,
  AlertTitle,
  Badge,
  Box,
  Button,
  Flex,
  FormControl,
  FormLabel,
  Heading,
  IconButton,
  Input,
  Select,
  SimpleGrid,
  Spinner,
  Switch,
  Text,
  useColorModeValue,
  useDisclosure,
  useToast,
  VStack,
} from "@chakra-ui/react";
import {
  IoCheckmarkDoneOutline,
  IoDownloadOutline,
  IoRefresh,
  IoTrashOutline,
} from "react-icons/io5";
import { useMutation, useQuery } from "react-query";
import { useNavigate } from "react-router-dom";
import PageHeader from "../components/PageHeader";
import SegmentedPicker from "../components/SegmentedPicker";
import IosBottomSheet from "../components/ios/IosBottomSheet";
import { TorrClient } from "../utils/TorrClient";
import { TorrRssFeed, TorrRssItemsTree, TorrRssRule } from "../types";

interface FlatFeed {
  path: string;
  name: string;
  feed: TorrRssFeed;
}

function flattenRssTree(tree: TorrRssItemsTree | undefined, prefix = ""): FlatFeed[] {
  if (!tree) return [];
  const result: FlatFeed[] = [];
  Object.keys(tree).forEach((key) => {
    const node = tree[key] as any;
    const path = prefix ? `${prefix}\\${key}` : key;
    if (node && typeof node === "object" && typeof node.url === "string") {
      result.push({ path, name: key, feed: node as TorrRssFeed });
    } else if (node && typeof node === "object") {
      result.push(...flattenRssTree(node as TorrRssItemsTree, path));
    }
  });
  return result;
}

const RssPage: React.FC = () => {
  const [tab, setTab] = useState(0); // 0 = Feeds, 1 = Rules
  const [selectedFeedPath, setSelectedFeedPath] = useState<string>("");
  const toast = useToast();
  const navigate = useNavigate();

  const surfaceBg = useColorModeValue("#FFFFFF", "#1C1C1E");
  const mutedBg = useColorModeValue("#F2F2F7", "#2C2C2E");
  const borderColor = useColorModeValue(
    "rgba(60, 60, 67, 0.14)",
    "rgba(255, 255, 255, 0.12)"
  );
  const mutedColor = useColorModeValue("#5B616E", "#A1A7B3");

  const { data: settings } = useQuery("settings-rss-check", TorrClient.getSettings);
  const { data: categories } = useQuery("rss-cats", TorrClient.getCategories);

  const {
    data: rssTree,
    isLoading: feedsLoading,
    isError: feedsError,
    refetch: refetchFeeds,
  } = useQuery("rssItems", () => TorrClient.getRssItems(true), {
    enabled: tab === 0,
  });

  const {
    data: rulesMap,
    isLoading: rulesLoading,
    isError: rulesError,
    refetch: refetchRules,
  } = useQuery("rssRules", TorrClient.getRssRules, {
    enabled: tab === 1,
  });

  const flatFeeds = useMemo(() => flattenRssTree(rssTree), [rssTree]);
  const activeFeed =
    flatFeeds.find((f) => f.path === selectedFeedPath) || flatFeeds[0] || null;

  // Add Feed modal
  const addFeedSheet = useDisclosure();
  const [feedUrl, setFeedUrl] = useState("");
  const [feedPath, setFeedPath] = useState("");
  const addFeedMut = useMutation(
    () => TorrClient.addRssFeed(feedUrl.trim(), feedPath.trim()),
    {
      onSuccess: () => {
        setFeedUrl("");
        setFeedPath("");
        addFeedSheet.onClose();
        toast({ title: "RSS feed added", status: "success", duration: 2000 });
        refetchFeeds();
      },
      onError: (err: any) => {
        toast({ title: "Failed to add feed", description: err?.message, status: "error" });
      },
    }
  );

  // Add / Edit Rule modal
  const ruleSheet = useDisclosure();
  const [ruleName, setRuleName] = useState("");
  const [mustContain, setMustContain] = useState("");
  const [mustNotContain, setMustNotContain] = useState("");
  const [useRegex, setUseRegex] = useState(false);
  const [assignedCategory, setAssignedCategory] = useState("");
  const [savePath, setSavePath] = useState("");
  const [ruleEnabled, setRuleEnabled] = useState(true);
  const [affectedFeedUrl, setAffectedFeedUrl] = useState("");

  const openNewRule = () => {
    setRuleName("");
    setMustContain("");
    setMustNotContain("");
    setUseRegex(false);
    setAssignedCategory("");
    setSavePath("");
    setRuleEnabled(true);
    setAffectedFeedUrl(flatFeeds[0]?.feed.url || "");
    ruleSheet.onOpen();
  };

  const saveRuleMut = useMutation(
    () =>
      TorrClient.setRssRule(ruleName.trim(), {
        enabled: ruleEnabled,
        mustContain,
        mustNotContain,
        useRegex,
        assignedCategory,
        savePath,
        affectedFeeds: affectedFeedUrl ? [affectedFeedUrl] : [],
      }),
    {
      onSuccess: () => {
        toast({ title: "Rule saved", status: "success", duration: 2000 });
        ruleSheet.onClose();
        refetchRules();
      },
      onError: (err: any) => {
        toast({ title: "Failed to save rule", description: err?.message, status: "error" });
      },
    }
  );

  const toggleRule = (name: string, rule: TorrRssRule) => {
    TorrClient.setRssRule(name, { ...rule, enabled: !rule.enabled })
      .then(() => refetchRules())
      .catch((err: any) => toast({ title: "Update failed", description: err?.message, status: "error" }));
  };

  const ruleEntries = Object.keys(rulesMap || {}).map((name) => ({
    name,
    rule: rulesMap![name],
  }));

  return (
    <Box>
      <PageHeader
        title="RSS Feeds"
        subtitle="Subscribe to torrent feeds and configure auto-download rules"
        buttonLabel={tab === 0 ? "Add Feed" : "Add Rule"}
        onAddButtonClick={tab === 0 ? addFeedSheet.onOpen : openNewRule}
        rightSlot={
          tab === 0 ? (
            <Button
              size="sm"
              variant="ghost"
              leftIcon={<IoRefresh size={16} />}
              onClick={() =>
                TorrClient.refreshRssItem("")
                  .then(() => {
                    toast({ title: "Refreshing feeds", status: "info", duration: 1600 });
                    setTimeout(() => refetchFeeds(), 800);
                  })
                  .catch((err: any) =>
                    toast({ title: "Refresh failed", description: err?.message, status: "error" })
                  )
              }
            >
              Refresh
            </Button>
          ) : undefined
        }
      />

      {settings && !settings.rss_processing_enabled && (
        <Alert status="info" borderRadius="14px" mb={5}>
          <AlertIcon />
          <Box flex={1}>
            <AlertTitle fontSize="sm">RSS fetching is currently disabled</AlertTitle>
            <AlertDescription fontSize="xs">
              Enable RSS processing in Settings under RSS to automatically poll feeds.
            </AlertDescription>
          </Box>
          <Button size="sm" onClick={() => navigate("/settings")}>
            Open Settings
          </Button>
        </Alert>
      )}

      <Box maxW="380px" mb={5}>
        <SegmentedPicker
          ariaLabel="RSS sections"
          options={["Feeds", "Auto-Download Rules"]}
          selected={tab}
          onSelect={setTab}
        />
      </Box>

      {tab === 0 && (
        <Box key="rss-feeds-panel" className="iqbit-tab-enter">
          {feedsLoading && (
            <Flex py={10} justifyContent="center" gap={2}>
              <Spinner size="sm" color="blue.500" />
              <Text fontSize="sm" color={mutedColor}>Loading RSS feeds...</Text>
            </Flex>
          )}
          {feedsError && (
            <Alert status="error" borderRadius="14px">
              <AlertIcon />
              <Text fontSize="sm" flex={1}>Failed to load RSS feeds.</Text>
              <Button size="sm" onClick={() => refetchFeeds()}>Retry</Button>
            </Alert>
          )}
          {!feedsLoading && !feedsError && flatFeeds.length === 0 && (
            <Box
              bg={surfaceBg}
              border="1px solid"
              borderColor={borderColor}
              borderRadius="18px"
              p={8}
              textAlign="center"
            >
              <Heading size="sm" mb={1}>No RSS feeds configured</Heading>
              <Text fontSize="sm" color={mutedColor} mb={4}>
                Add a feed URL to browse new releases and download them in one click.
              </Text>
              <Button colorScheme="blue" onClick={addFeedSheet.onOpen}>
                Add Feed
              </Button>
            </Box>
          )}
          {!feedsLoading && !feedsError && flatFeeds.length > 0 && (
            <SimpleGrid columns={{ base: 1, lg: 3 }} spacing={4} alignItems="start">
              {/* Feed list */}
              <Box
                bg={surfaceBg}
                border="1px solid"
                borderColor={borderColor}
                borderRadius="16px"
                p={3}
              >
                <Text fontSize="xs" fontWeight={600} color={mutedColor} px={2} mb={2}>
                  Subscribed Feeds ({flatFeeds.length})
                </Text>
                <VStack spacing={1.5} align="stretch">
                  {flatFeeds.map(({ path, name, feed }) => {
                    const unread = (feed.articles || []).filter((a) => !a.isRead).length;
                    const active = activeFeed?.path === path;
                    return (
                      <Flex
                        key={path}
                        alignItems="center"
                        justifyContent="space-between"
                        px={3}
                        py={2.5}
                        borderRadius="10px"
                        bg={active ? "rgba(0, 122, 255, 0.12)" : "transparent"}
                        gap={2}
                      >
                        <Box
                          as="button"
                          type="button"
                          textAlign="left"
                          flex={1}
                          minW={0}
                          onClick={() => setSelectedFeedPath(path)}
                        >
                          <Flex alignItems="center" gap={2}>
                            <Text fontSize="sm" fontWeight={active ? 600 : 500} noOfLines={1}>
                              {feed.title || name}
                            </Text>
                            {unread > 0 && (
                              <Badge colorScheme="blue" borderRadius="full" fontSize="10px">
                                {unread}
                              </Badge>
                            )}
                          </Flex>
                          <Text fontSize="xs" color={mutedColor} noOfLines={1}>
                            {feed.url}
                          </Text>
                        </Box>
                        <IconButton
                          aria-label={`Remove feed ${name}`}
                          icon={<IoTrashOutline size={15} />}
                          size="xs"
                          variant="ghost"
                          colorScheme="red"
                          onClick={() =>
                            TorrClient.removeRssItem(path)
                              .then(() => {
                                toast({ title: "Feed removed", status: "success", duration: 1800 });
                                refetchFeeds();
                              })
                              .catch((err: any) =>
                                toast({ title: "Remove failed", description: err?.message, status: "error" })
                              )
                          }
                        />
                      </Flex>
                    );
                  })}
                </VStack>
              </Box>

              {/* Articles */}
              <Box
                gridColumn={{ base: "span 1", lg: "span 2" }}
                bg={surfaceBg}
                border="1px solid"
                borderColor={borderColor}
                borderRadius="16px"
                p={4}
              >
                <Flex justifyContent="space-between" alignItems="center" gap={2} mb={3} flexWrap="wrap">
                  <Heading as="h2" size="sm" noOfLines={1}>
                    {activeFeed?.feed.title || activeFeed?.name || "Articles"}
                  </Heading>
                  {activeFeed && (
                    <Button
                      size="xs"
                      variant="ghost"
                      leftIcon={<IoCheckmarkDoneOutline size={15} />}
                      onClick={() =>
                        TorrClient.markRssAsRead(activeFeed.path)
                          .then(() => refetchFeeds())
                      }
                    >
                      Mark All Read
                    </Button>
                  )}
                </Flex>

                {activeFeed && (activeFeed.feed.articles || []).length === 0 ? (
                  <Box bg={mutedBg} borderRadius="12px" p={6} textAlign="center">
                    <Text fontSize="sm" color={mutedColor}>
                      No articles found in this feed yet. Try refreshing.
                    </Text>
                  </Box>
                ) : (
                  <VStack spacing={2.5} align="stretch">
                    {(activeFeed?.feed.articles || []).map((article) => (
                      <Flex
                        key={article.id}
                        bg={mutedBg}
                        borderRadius="12px"
                        p={3.5}
                        alignItems="flex-start"
                        justifyContent="space-between"
                        gap={3}
                        flexWrap={{ base: "wrap", sm: "nowrap" }}
                      >
                        <Box minW={0} flex={1}>
                          <Flex alignItems="center" gap={2}>
                            {!article.isRead && (
                              <Box
                                w="7px"
                                h="7px"
                                borderRadius="full"
                                bg="blue.500"
                                flexShrink={0}
                                aria-label="Unread article"
                              />
                            )}
                            <Text fontSize="sm" fontWeight={article.isRead ? 500 : 600}>
                              {article.title}
                            </Text>
                          </Flex>
                          {article.date && (
                            <Text fontSize="xs" color={mutedColor} mt={1}>
                              {new Date(article.date).toLocaleString()}
                            </Text>
                          )}
                        </Box>
                        <Flex gap={1.5} flexShrink={0}>
                          {!article.isRead && activeFeed && (
                            <Button
                              size="xs"
                              variant="ghost"
                              onClick={() =>
                                TorrClient.markRssAsRead(activeFeed.path, article.id).then(() =>
                                  refetchFeeds()
                                )
                              }
                            >
                              Read
                            </Button>
                          )}
                          {article.torrentURL && (
                            <Button
                              size="xs"
                              colorScheme="blue"
                              leftIcon={<IoDownloadOutline size={14} />}
                              onClick={() =>
                                TorrClient.addTorrent("urls", article.torrentURL!)
                                  .then(() =>
                                    toast({
                                      title: "Added from RSS",
                                      description: article.title,
                                      status: "success",
                                      duration: 2200,
                                    })
                                  )
                                  .catch((err: any) =>
                                    toast({
                                      title: "Failed to add torrent",
                                      description: err?.message,
                                      status: "error",
                                    })
                                  )
                              }
                            >
                              Download
                            </Button>
                          )}
                        </Flex>
                      </Flex>
                    ))}
                  </VStack>
                )}
              </Box>
            </SimpleGrid>
          )}
        </Box>
      )}

      {tab === 1 && (
        <Box key="rss-rules-panel" className="iqbit-tab-enter">
          {rulesLoading && (
            <Flex py={10} justifyContent="center" gap={2}>
              <Spinner size="sm" color="blue.500" />
              <Text fontSize="sm" color={mutedColor}>Loading RSS rules...</Text>
            </Flex>
          )}
          {rulesError && (
            <Alert status="error" borderRadius="14px">
              <AlertIcon />
              <Text fontSize="sm" flex={1}>Failed to load RSS rules.</Text>
              <Button size="sm" onClick={() => refetchRules()}>Retry</Button>
            </Alert>
          )}
          {!rulesLoading && !rulesError && ruleEntries.length === 0 && (
            <Box
              bg={surfaceBg}
              border="1px solid"
              borderColor={borderColor}
              borderRadius="18px"
              p={8}
              textAlign="center"
            >
              <Heading size="sm" mb={1}>No auto-download rules</Heading>
              <Text fontSize="sm" color={mutedColor} mb={4}>
                Create a rule to automatically download matching items from subscribed RSS feeds.
              </Text>
              <Button colorScheme="blue" onClick={openNewRule}>
                Create Rule
              </Button>
            </Box>
          )}
          <SimpleGrid columns={{ base: 1, md: 2 }} spacing={3}>
            {ruleEntries.map(({ name, rule }) => (
              <Box
                key={name}
                bg={surfaceBg}
                border="1px solid"
                borderColor={borderColor}
                borderRadius="16px"
                p={4}
              >
                <Flex justifyContent="space-between" alignItems="center" mb={2}>
                  <Heading size="sm">{name}</Heading>
                  <Flex alignItems="center" gap={2}>
                    <Switch
                      isChecked={Boolean(rule.enabled)}
                      aria-label={`Toggle rule ${name}`}
                      onChange={() => toggleRule(name, rule)}
                    />
                    <IconButton
                      aria-label={`Delete rule ${name}`}
                      icon={<IoTrashOutline size={16} />}
                      size="sm"
                      variant="ghost"
                      colorScheme="red"
                      onClick={() =>
                        TorrClient.removeRssRule(name)
                          .then(() => {
                            toast({ title: "Rule deleted", status: "success", duration: 1800 });
                            refetchRules();
                          })
                          .catch((err: any) =>
                            toast({ title: "Delete failed", description: err?.message, status: "error" })
                          )
                      }
                    />
                  </Flex>
                </Flex>
                <VStack align="stretch" spacing={1} fontSize="xs" color={mutedColor}>
                  <Text>Must contain: {rule.mustContain || "Any"}</Text>
                  {rule.mustNotContain && <Text>Must not contain: {rule.mustNotContain}</Text>}
                  {rule.assignedCategory && <Text>Category: {rule.assignedCategory}</Text>}
                  {rule.useRegex && <Badge w="fit-content" fontSize="10px">Regex</Badge>}
                </VStack>
              </Box>
            ))}
          </SimpleGrid>
        </Box>
      )}

      {/* Add Feed Sheet */}
      <IosBottomSheet title="Add RSS Feed" disclosure={addFeedSheet}>
        <VStack spacing={4} align="stretch">
          <FormControl isRequired>
            <FormLabel fontSize="sm">Feed URL</FormLabel>
            <Input
              placeholder="https://example.com/rss.xml"
              value={feedUrl}
              onChange={(e) => setFeedUrl(e.target.value)}
            />
          </FormControl>
          <FormControl>
            <FormLabel fontSize="sm">Folder Path (Optional)</FormLabel>
            <Input
              placeholder="Shows"
              value={feedPath}
              onChange={(e) => setFeedPath(e.target.value)}
            />
          </FormControl>
          <Button
            colorScheme="blue"
            isLoading={addFeedMut.isLoading}
            isDisabled={!feedUrl.trim()}
            onClick={() => addFeedMut.mutate()}
          >
            Subscribe
          </Button>
        </VStack>
      </IosBottomSheet>

      {/* Add Rule Sheet */}
      <IosBottomSheet title="New RSS Rule" disclosure={ruleSheet}>
        <VStack spacing={4} align="stretch">
          <FormControl isRequired>
            <FormLabel fontSize="sm">Rule Name</FormLabel>
            <Input
              placeholder="Linux ISOs"
              value={ruleName}
              onChange={(e) => setRuleName(e.target.value)}
            />
          </FormControl>
          <FormControl>
            <FormLabel fontSize="sm">Must Contain</FormLabel>
            <Input
              placeholder="ubuntu 1080p"
              value={mustContain}
              onChange={(e) => setMustContain(e.target.value)}
            />
          </FormControl>
          <FormControl>
            <FormLabel fontSize="sm">Must Not Contain</FormLabel>
            <Input
              placeholder="beta"
              value={mustNotContain}
              onChange={(e) => setMustNotContain(e.target.value)}
            />
          </FormControl>
          <FormControl>
            <FormLabel fontSize="sm">Apply to Feed</FormLabel>
            <Select
              placeholder="Select feed"
              value={affectedFeedUrl}
              onChange={(e) => setAffectedFeedUrl(e.target.value)}
            >
              {flatFeeds.map((f) => (
                <option key={f.path} value={f.feed.url}>
                  {f.feed.title || f.name}
                </option>
              ))}
            </Select>
          </FormControl>
          <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={3}>
            <FormControl>
              <FormLabel fontSize="sm">Category</FormLabel>
              <Select
                placeholder="None"
                value={assignedCategory}
                onChange={(e) => setAssignedCategory(e.target.value)}
              >
                {Object.values(categories || {}).map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </FormControl>
            <FormControl>
              <FormLabel fontSize="sm">Save Path</FormLabel>
              <Input
                placeholder="Default"
                value={savePath}
                onChange={(e) => setSavePath(e.target.value)}
              />
            </FormControl>
          </SimpleGrid>
          <Flex gap={6}>
            <FormControl display="flex" alignItems="center" w="auto" gap={2}>
              <FormLabel fontSize="sm" mb={0}>Use Regex</FormLabel>
              <Switch isChecked={useRegex} onChange={(e) => setUseRegex(e.target.checked)} />
            </FormControl>
            <FormControl display="flex" alignItems="center" w="auto" gap={2}>
              <FormLabel fontSize="sm" mb={0}>Enabled</FormLabel>
              <Switch isChecked={ruleEnabled} onChange={(e) => setRuleEnabled(e.target.checked)} />
            </FormControl>
          </Flex>
          <Button
            colorScheme="blue"
            isLoading={saveRuleMut.isLoading}
            isDisabled={!ruleName.trim()}
            onClick={() => saveRuleMut.mutate()}
          >
            Save Rule
          </Button>
        </VStack>
      </IosBottomSheet>
    </Box>
  );
};

export default RssPage;
