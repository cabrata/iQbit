import React, { useMemo, useState } from "react";
import {
  Alert,
  AlertIcon,
  Badge,
  Box,
  Button,
  Flex,
  FormControl,
  FormLabel,
  Input,
  Spinner,
  Switch,
  Text,
  useColorModeValue,
  useToast,
} from "@chakra-ui/react";
import { IoCopyOutline, IoRefresh } from "react-icons/io5";
import { useQuery } from "react-query";
import PageHeader from "../components/PageHeader";
import SegmentedPicker from "../components/SegmentedPicker";
import { TorrClient } from "../utils/TorrClient";
import { copyToClipboard } from "../utils/clipboard";

const LOG_TYPES: { [k: number]: { label: string; scheme: string } } = {
  1: { label: "Normal", scheme: "gray" },
  2: { label: "Info", scheme: "blue" },
  4: { label: "Warning", scheme: "orange" },
  8: { label: "Critical", scheme: "red" },
};

export interface LogsPageProps {
  embedded?: boolean;
}

const LogsPage: React.FC<LogsPageProps> = ({ embedded = false }) => {
  const [tab, setTab] = useState(0); // 0 = Execution Log, 1 = Peer Log
  const [search, setSearch] = useState("");
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [filters, setFilters] = useState({
    normal: true,
    info: true,
    warning: true,
    critical: true,
  });
  const toast = useToast();

  const surfaceBg = useColorModeValue("#FFFFFF", "#1C1C1E");
  const borderColor = useColorModeValue(
    "rgba(60, 60, 67, 0.14)",
    "rgba(255, 255, 255, 0.12)"
  );
  const mutedColor = useColorModeValue("#5B616E", "#A1A7B3");
  const rowAlt = useColorModeValue("rgba(0,0,0,0.02)", "rgba(255,255,255,0.03)");

  const {
    data: mainLogs,
    isLoading: mainLoading,
    isError: mainError,
    refetch: refetchMain,
  } = useQuery(
    ["mainLogs", filters],
    () => TorrClient.getMainLog(filters),
    {
      enabled: tab === 0,
      refetchInterval: autoRefresh && tab === 0 ? 4000 : false,
    }
  );

  const {
    data: peerLogs,
    isLoading: peerLoading,
    isError: peerError,
    refetch: refetchPeer,
  } = useQuery("peerLogs", () => TorrClient.getPeerLog(-1), {
    enabled: tab === 1,
    refetchInterval: autoRefresh && tab === 1 ? 4000 : false,
  });

  const visibleMain = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (mainLogs || [])
      .slice()
      .reverse()
      .filter((entry) => !q || entry.message.toLowerCase().includes(q));
  }, [mainLogs, search]);

  const visiblePeer = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (peerLogs || [])
      .slice()
      .reverse()
      .filter(
        (entry) =>
          !q ||
          entry.ip.toLowerCase().includes(q) ||
          (entry.reason || "").toLowerCase().includes(q)
      );
  }, [peerLogs, search]);

  const copyVisible = async () => {
    const lines =
      tab === 0
        ? visibleMain.map(
            (e) =>
              `[${new Date(e.timestamp * 1000).toISOString()}] [${LOG_TYPES[e.type]?.label || e.type}] ${e.message}`
          )
        : visiblePeer.map(
            (e) =>
              `[${new Date(e.timestamp * 1000).toISOString()}] ${e.ip} ${e.blocked ? "BLOCKED" : "OK"} ${e.reason}`
          );
    const ok = await copyToClipboard(lines.join("\n"));
    if (ok) {
      toast({ title: `Copied ${lines.length} log entries`, status: "success", duration: 1800 });
    } else {
      toast({ title: "Copy failed", status: "error" });
    }
  };

  return (
    <Box>
      {!embedded ? (
        <PageHeader
          title="Execution Logs"
          subtitle="Inspect daemon events and peer connection filters"
          rightSlot={
            <>
              <Button
                size="sm"
                variant="ghost"
                leftIcon={<IoCopyOutline size={15} />}
                onClick={copyVisible}
              >
                Copy
              </Button>
              <Button
                size="sm"
                variant="ghost"
                leftIcon={<IoRefresh size={15} />}
                onClick={() => (tab === 0 ? refetchMain() : refetchPeer())}
              >
                Refresh
              </Button>
            </>
          }
        />
      ) : (
        <Flex justifyContent="flex-end" gap={2} mb={3}>
          <Button
            size="sm"
            variant="outline"
            leftIcon={<IoCopyOutline size={15} />}
            onClick={copyVisible}
          >
            Copy
          </Button>
          <Button
            size="sm"
            variant="outline"
            leftIcon={<IoRefresh size={15} />}
            onClick={() => (tab === 0 ? refetchMain() : refetchPeer())}
          >
            Refresh
          </Button>
        </Flex>
      )}

      <Box maxW="360px" mb={4}>
        <SegmentedPicker
          ariaLabel="Log type"
          options={["Execution Log", "Peer Log"]}
          selected={tab}
          onSelect={setTab}
        />
      </Box>

      <Flex
        bg={surfaceBg}
        border="1px solid"
        borderColor={borderColor}
        borderRadius="16px"
        p={3}
        mb={4}
        gap={3}
        alignItems="center"
        flexWrap="wrap"
      >
        <Input
          placeholder="Search log messages..."
          aria-label="Search log messages"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          flex={1}
          minW="180px"
          size="sm"
          borderRadius="9px"
        />

        {tab === 0 && (
          <Flex gap={1.5} flexWrap="wrap">
            {(["normal", "info", "warning", "critical"] as const).map((level) => {
              const active = filters[level];
              return (
                <Button
                  key={level}
                  size="xs"
                  borderRadius="full"
                  variant={active ? "solid" : "outline"}
                  colorScheme={
                    level === "critical"
                      ? "red"
                      : level === "warning"
                      ? "orange"
                      : level === "info"
                      ? "blue"
                      : "gray"
                  }
                  onClick={() => setFilters((f) => ({ ...f, [level]: !f[level] }))}
                  textTransform="capitalize"
                >
                  {level}
                </Button>
              );
            })}
          </Flex>
        )}

        <FormControl display="flex" alignItems="center" w="auto" gap={2}>
          <FormLabel fontSize="xs" mb={0} whiteSpace="nowrap">
            Auto-refresh
          </FormLabel>
          <Switch
            size="sm"
            isChecked={autoRefresh}
            onChange={(e) => setAutoRefresh(e.target.checked)}
          />
        </FormControl>
      </Flex>

      <Box
        key={tab}
        className="iqbit-tab-enter"
        bg={surfaceBg}
        border="1px solid"
        borderColor={borderColor}
        borderRadius="16px"
        overflow="hidden"
      >
        {tab === 0 && (
          <>
            {mainLoading && (
              <Flex py={10} justifyContent="center" gap={2}>
                <Spinner size="sm" color="blue.500" />
                <Text fontSize="sm" color={mutedColor}>Loading logs...</Text>
              </Flex>
            )}
            {mainError && (
              <Alert status="error">
                <AlertIcon />
                <Text fontSize="sm" flex={1}>Could not load execution log.</Text>
                <Button size="xs" onClick={() => refetchMain()}>Retry</Button>
              </Alert>
            )}
            {!mainLoading && !mainError && visibleMain.length === 0 && (
              <Text fontSize="sm" color={mutedColor} py={8} textAlign="center">
                No execution log entries match the current filters.
              </Text>
            )}
            {visibleMain.slice(0, 200).map((entry, idx) => {
              const meta = LOG_TYPES[entry.type] || { label: "Log", scheme: "gray" };
              return (
                <Flex
                  key={entry.id}
                  px={4}
                  py={2.5}
                  gap={3}
                  alignItems="flex-start"
                  bg={idx % 2 === 1 ? rowAlt : "transparent"}
                  borderBottom="1px solid"
                  borderColor={borderColor}
                  fontSize="xs"
                >
                  <Badge colorScheme={meta.scheme} fontSize="10px" flexShrink={0} mt={0.5}>
                    {meta.label}
                  </Badge>
                  <Text
                    color={mutedColor}
                    flexShrink={0}
                    className="tabular-nums"
                    display={{ base: "none", sm: "block" }}
                  >
                    {new Date(entry.timestamp * 1000).toLocaleTimeString()}
                  </Text>
                  <Text wordBreak="break-word" flex={1} fontFamily="monospace">
                    {entry.message}
                  </Text>
                </Flex>
              );
            })}
          </>
        )}

        {tab === 1 && (
          <>
            {peerLoading && (
              <Flex py={10} justifyContent="center" gap={2}>
                <Spinner size="sm" color="blue.500" />
                <Text fontSize="sm" color={mutedColor}>Loading peer log...</Text>
              </Flex>
            )}
            {peerError && (
              <Alert status="error">
                <AlertIcon />
                <Text fontSize="sm" flex={1}>Could not load peer log.</Text>
                <Button size="xs" onClick={() => refetchPeer()}>Retry</Button>
              </Alert>
            )}
            {!peerLoading && !peerError && visiblePeer.length === 0 && (
              <Text fontSize="sm" color={mutedColor} py={8} textAlign="center">
                No peer log entries recorded.
              </Text>
            )}
            {visiblePeer.slice(0, 200).map((entry, idx) => (
              <Flex
                key={entry.id}
                px={4}
                py={2.5}
                gap={3}
                alignItems="center"
                bg={idx % 2 === 1 ? rowAlt : "transparent"}
                borderBottom="1px solid"
                borderColor={borderColor}
                fontSize="xs"
              >
                <Badge colorScheme={entry.blocked ? "red" : "green"} fontSize="10px" flexShrink={0}>
                  {entry.blocked ? "Blocked" : "Allowed"}
                </Badge>
                <Text fontWeight={600} className="tabular-nums" flexShrink={0}>
                  {entry.ip}
                </Text>
                <Text color={mutedColor} flex={1} noOfLines={1}>
                  {entry.reason || "No reason reported"}
                </Text>
                <Text color={mutedColor} className="tabular-nums" display={{ base: "none", sm: "block" }}>
                  {new Date(entry.timestamp * 1000).toLocaleTimeString()}
                </Text>
              </Flex>
            ))}
          </>
        )}
      </Box>
    </Box>
  );
};

export default LogsPage;
