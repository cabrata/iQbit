import React, { useMemo, useState } from "react";
import {
  Alert,
  AlertIcon,
  Badge,
  Box,
  Button,
  Divider,
  Flex,
  FormControl,
  FormLabel,
  Heading,
  IconButton,
  Input,
  Progress,
  Select,
  SimpleGrid,
  Spinner,
  Switch,
  Tag,
  TagCloseButton,
  TagLabel,
  Text,
  Textarea,
  Tooltip,
  useColorModeValue,
  useToast,
} from "@chakra-ui/react";
import {
  IoArrowDownCircleOutline,
  IoArrowDownOutline,
  IoArrowUpCircleOutline,
  IoArrowUpOutline,
  IoBanOutline,
  IoCheckmarkOutline,
  IoClose,
  IoCopyOutline,
  IoDownloadOutline,
  IoMagnetOutline,
  IoPause,
  IoPencilOutline,
  IoPlay,
  IoRefresh,
  IoSync,
  IoTrashOutline,
} from "react-icons/io5";
import { useMutation, useQuery, useQueryClient } from "react-query";
import {
  TorrCategory,
  TorrPeerInfo,
  TorrTorrentFile,
  TorrTorrentInfo,
} from "../types";
import { TorrClient } from "../utils/TorrClient";
import SegmentedPicker from "./SegmentedPicker";
import ActivityRing from "./ActivityRing";
import SwarmVisualizer from "./SwarmVisualizer";
import stateDictionary, {
  getStateColorScheme,
  isTorrentPausedState,
} from "../utils/StateDictionary";
import { formatBytes, formatETA, formatSpeed } from "../utils/createETAString";
import { copyToClipboard } from "../utils/clipboard";

export interface TorrentInspectorProps {
  torrent: TorrTorrentInfo;
  categories: TorrCategory[];
  allTags: string[];
  onClose: () => void;
  onSync: () => void;
  onRename: (torrent: TorrTorrentInfo) => void;
  onDelete: (torrent: TorrTorrentInfo, deleteFiles: boolean) => void;
}

const TRACKER_STATUS: { [code: number]: { label: string; scheme: string } } = {
  0: { label: "Disabled", scheme: "gray" },
  1: { label: "Uncontacted", scheme: "gray" },
  2: { label: "Working", scheme: "green" },
  3: { label: "Updating", scheme: "blue" },
  4: { label: "Error", scheme: "red" },
};

const PRIORITY_LABELS: { [p: number]: string } = {
  0: "Skip",
  1: "Normal",
  6: "High",
  7: "Maximal",
};

export const TorrentInspector: React.FC<TorrentInspectorProps> = ({
  torrent,
  categories,
  allTags,
  onClose,
  onSync,
  onRename,
  onDelete,
}) => {
  const [tab, setTab] = useState(0);
  const toast = useToast();
  const queryClient = useQueryClient();

  const cardBg = useColorModeValue("#F2F2F7", "#2C2C2E");
  const borderColor = useColorModeValue(
    "rgba(60, 60, 67, 0.14)",
    "rgba(255, 255, 255, 0.12)"
  );
  const mutedColor = useColorModeValue("#6B7280", "#9CA3AF");
  const itemBg = useColorModeValue("#FFFFFF", "#1C1C1E");

  const isPaused = isTorrentPausedState(torrent.state);
  const isDone = (torrent.progress || 0) >= 1;
  const stateMeta = stateDictionary[torrent.state] || stateDictionary.unknown;

  const copyText = async (value: string, label: string) => {
    const ok = await copyToClipboard(value);
    if (ok) {
      toast({ title: `${label} copied`, status: "success", duration: 1800 });
    } else {
      toast({ title: `Could not copy ${label}`, status: "error", duration: 2200 });
    }
  };

  // Overview properties & pieces map queries
  const { data: propsData } = useQuery(
    ["torrentProps", torrent.hash],
    () => TorrClient.getTorrentProperties(torrent.hash),
    { enabled: tab === 0, refetchInterval: 4000 }
  );

  const { data: pieceStates } = useQuery(
    ["torrentPieceStates", torrent.hash],
    () => TorrClient.getTorrentPieceStates(torrent.hash),
    { enabled: tab === 0, refetchInterval: 5000 }
  );

  // Files tab query
  const [fileSearch, setFileSearch] = useState("");
  const [renamingFilePath, setRenamingFilePath] = useState<string | null>(null);
  const [renameFileVal, setRenameFileVal] = useState("");
  const {
    data: files,
    isLoading: filesLoading,
    isError: filesError,
    refetch: refetchFiles,
  } = useQuery(
    ["torrentFiles", torrent.hash],
    () => TorrClient.getTorrentFiles(torrent.hash),
    { enabled: tab === 1, refetchInterval: 4000 }
  );

  // Trackers & Web Seeds queries
  const [newTrackers, setNewTrackers] = useState("");
  const [editingTrackerUrl, setEditingTrackerUrl] = useState<string | null>(null);
  const [editTrackerVal, setEditTrackerVal] = useState("");
  const {
    data: trackers,
    isLoading: trackersLoading,
    isError: trackersError,
    refetch: refetchTrackers,
  } = useQuery(
    ["torrentTrackers", torrent.hash],
    () => TorrClient.getTorrentTrackers(torrent.hash),
    { enabled: tab === 2, refetchInterval: 5000 }
  );

  const { data: webSeeds } = useQuery(
    ["torrentWebSeeds", torrent.hash],
    () => TorrClient.getTorrentWebSeeds(torrent.hash),
    { enabled: tab === 2, refetchInterval: 8000 }
  );

  // Peers tab query
  const [newPeers, setNewPeers] = useState("");
  const {
    data: peersResp,
    isLoading: peersLoading,
    isError: peersError,
    refetch: refetchPeers,
  } = useQuery(
    ["torrentPeers", torrent.hash],
    () => TorrClient.getTorrentPeers(torrent.hash, 0),
    { enabled: tab === 3, refetchInterval: 3000 }
  );

  // Form states for overview controls
  const [moveLocation, setMoveLocation] = useState(torrent.save_path || "");
  const [dlLimitKiB, setDlLimitKiB] = useState(
    torrent.dl_limit > 0 ? String(Math.round(torrent.dl_limit / 1024)) : "0"
  );
  const [ulLimitKiB, setUlLimitKiB] = useState(
    torrent.up_limit > 0 ? String(Math.round(torrent.up_limit / 1024)) : "0"
  );
  const [ratioLimit, setRatioLimit] = useState(
    torrent.ratio_limit !== undefined ? String(torrent.ratio_limit) : "-2"
  );
  const [seedingLimit, setSeedingLimit] = useState(
    torrent.seeding_time_limit !== undefined ? String(torrent.seeding_time_limit) : "-2"
  );
  const [tagInput, setTagInput] = useState("");

  const notifyOk = (title: string) => {
    toast({ title, status: "success", duration: 1800 });
    onSync();
  };
  const notifyErr = (err: any) => {
    toast({
      title: "Action failed",
      description: err?.message || "Server rejected the request.",
      status: "error",
      duration: 2800,
    });
  };

  const pauseResumeMut = useMutation(
    () => (isPaused ? TorrClient.resume(torrent.hash) : TorrClient.pause(torrent.hash)),
    {
      onSuccess: () => notifyOk(isPaused ? "Torrent resumed" : "Torrent paused"),
      onError: notifyErr,
    }
  );

  const recheckMut = useMutation(() => TorrClient.recheck(torrent.hash), {
    onSuccess: () => notifyOk("Recheck started"),
    onError: notifyErr,
  });

  const reannounceMut = useMutation(() => TorrClient.reannounce(torrent.hash), {
    onSuccess: () => {
      notifyOk("Trackers reannounced");
      refetchTrackers();
    },
    onError: notifyErr,
  });

  const exportMut = useMutation(async () => {
    const blob = await TorrClient.exportTorrent(torrent.hash);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${torrent.name || torrent.hash}.torrent`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, {
    onSuccess: () => { toast({ title: "Torrent file exported", status: "success", duration: 1800 }); },
    onError: notifyErr,
  });

  const setFilePrioMut = useMutation(
    ({ ids, priority }: { ids: string; priority: 0 | 1 | 6 | 7 }) =>
      TorrClient.setFilePriority(torrent.hash, ids, priority),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(["torrentFiles", torrent.hash]);
      },
      onError: notifyErr,
    }
  );

  const addTrackersMut = useMutation(
    () => TorrClient.addTrackers(torrent.hash, newTrackers.trim()),
    {
      onSuccess: () => {
        setNewTrackers("");
        notifyOk("Trackers added");
        refetchTrackers();
      },
      onError: notifyErr,
    }
  );

  const removeTrackerMut = useMutation(
    (url: string) => TorrClient.removeTrackers(torrent.hash, url),
    {
      onSuccess: () => {
        notifyOk("Tracker removed");
        refetchTrackers();
      },
      onError: notifyErr,
    }
  );

  const addPeersMut = useMutation(
    () => TorrClient.addPeers(torrent.hash, newPeers.trim()),
    {
      onSuccess: () => {
        setNewPeers("");
        notifyOk("Peers added");
        refetchPeers();
      },
      onError: notifyErr,
    }
  );

  const renameFileMut = useMutation(
    ({ oldPath, newPath }: { oldPath: string; newPath: string }) =>
      TorrClient.renameFile(torrent.hash, oldPath, newPath),
    {
      onSuccess: () => {
        setRenamingFilePath(null);
        setRenameFileVal("");
        queryClient.invalidateQueries(["torrentFiles", torrent.hash]);
        notifyOk("File renamed");
      },
      onError: notifyErr,
    }
  );

  const editTrackerMut = useMutation(
    ({ origUrl, newUrl }: { origUrl: string; newUrl: string }) =>
      TorrClient.editTracker(torrent.hash, origUrl, newUrl),
    {
      onSuccess: () => {
        setEditingTrackerUrl(null);
        setEditTrackerVal("");
        refetchTrackers();
        notifyOk("Tracker updated");
      },
      onError: notifyErr,
    }
  );

  const banPeerMut = useMutation(
    (peerAddr: string) => TorrClient.banPeers(peerAddr),
    {
      onSuccess: () => {
        refetchPeers();
        notifyOk("Peer banned");
      },
      onError: notifyErr,
    }
  );

  const pieceBuckets = useMemo(() => {
    const pieces = pieceStates || [];
    if (pieces.length === 0) return [];
    const bucketCount = Math.min(120, pieces.length);
    const out: string[] = [];
    for (let b = 0; b < bucketCount; b++) {
      const start = Math.floor((b * pieces.length) / bucketCount);
      const end = Math.max(start + 1, Math.floor(((b + 1) * pieces.length) / bucketCount));
      let hasDownloading = false;
      let haveCount = 0;
      for (let i = start; i < end; i++) {
        if (pieces[i] === 1) hasDownloading = true;
        if (pieces[i] === 2) haveCount += 1;
      }
      if (hasDownloading) {
        out.push("#F59E0B");
      } else if (haveCount > 0 && haveCount >= (end - start) / 2) {
        out.push(isDone ? "#1F8A42" : "#007AFF");
      } else {
        out.push("transparent");
      }
    }
    return out;
  }, [pieceStates, isDone]);

  const filteredFiles = useMemo(() => {
    const list: TorrTorrentFile[] = files || [];
    const q = fileSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter((f) => f.name.toLowerCase().includes(q));
  }, [files, fileSearch]);

  const peerList: Array<{ key: string; peer: TorrPeerInfo }> = useMemo(() => {
    const raw = peersResp?.peers || {};
    return Object.keys(raw).map((k) => ({
      key: k,
      peer: raw[k] as TorrPeerInfo,
    }));
  }, [peersResp]);

  const currentTags = useMemo(
    () =>
      (torrent.tags || "")
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
    [torrent.tags]
  );

  const etaStr = formatETA(torrent.eta);

  return (
    <Flex flexDirection="column" h="100%" minH={0} gap={4}>
      {/* Header */}
      <Flex alignItems="flex-start" justifyContent="space-between" gap={3}>
        <Box minW={0} flex={1}>
          <Flex alignItems="center" gap={2} mb={1} flexWrap="wrap">
            <Badge
              colorScheme={getStateColorScheme(torrent.state)}
              borderRadius="6px"
              px={2}
              py={0.5}
              fontSize="xs"
            >
              {stateMeta.short}
            </Badge>
            {torrent.category && (
              <Badge variant="subtle" borderRadius="6px" px={2} py={0.5} fontSize="xs">
                {torrent.category}
              </Badge>
            )}
          </Flex>
          <Heading as="h2" size="sm" wordBreak="break-word" lineHeight="1.35">
            {torrent.name}
          </Heading>
        </Box>
        <Flex gap={1} flexShrink={0}>
          <Tooltip label={isPaused ? "Resume torrent" : "Pause torrent"} hasArrow>
            <IconButton
              aria-label={isPaused ? "Resume torrent" : "Pause torrent"}
              icon={isPaused ? <IoPlay size={18} /> : <IoPause size={18} />}
              size="sm"
              variant={isPaused ? "solid" : "ghost"}
              colorScheme="blue"
              isLoading={pauseResumeMut.isLoading}
              onClick={() => pauseResumeMut.mutate()}
            />
          </Tooltip>
          <Tooltip label="Delete torrent" hasArrow>
            <IconButton
              aria-label="Delete torrent"
              icon={<IoTrashOutline size={17} />}
              size="sm"
              variant="ghost"
              colorScheme="red"
              onClick={() => onDelete(torrent, false)}
            />
          </Tooltip>
          <Tooltip label="Close inspector" hasArrow>
            <IconButton
              aria-label="Close inspector"
              icon={<IoClose size={20} />}
              size="sm"
              variant="ghost"
              onClick={onClose}
            />
          </Tooltip>
        </Flex>
      </Flex>

      {/* Draggable Liquid Glass Tab Switcher */}
      <SegmentedPicker
        ariaLabel="Torrent inspector sections"
        options={["Overview", "Files", "Trackers", "Peers"]}
        selected={tab}
        onSelect={setTab}
      />

      {/* Tab Body */}
      <Box key={tab} flex={1} overflowY="auto" pr={1} minH={0} className="iqbit-tab-enter">
        {tab === 0 && (
          <Flex flexDirection="column" gap={4}>
            {/* Progress & Ratio */}
            <Box bg={cardBg} borderRadius="14px" p={4}>
              <Flex justifyContent="space-between" alignItems="baseline" mb={2}>
                <Text fontSize="2xl" fontWeight={700} color="blue.500" className="tabular-nums">
                  {(100 * (torrent.progress || 0)).toFixed(1)}%
                </Text>
                <Text fontSize="sm" fontWeight={500} color={mutedColor} className="tabular-nums">
                  {etaStr ? `ETA ${etaStr}` : stateMeta.short}
                </Text>
              </Flex>
              <Progress
                value={100 * (torrent.progress || 0)}
                colorScheme={isDone ? "green" : "blue"}
                size="sm"
                borderRadius="full"
                mb={3}
              />
              {pieceBuckets.length > 0 && (
                <Box mb={3}>
                  <Flex justifyContent="space-between" alignItems="center" mb={1}>
                    <Text fontSize="xs" color={mutedColor} fontWeight={500}>
                      Pieces Map
                    </Text>
                    <Flex gap={2.5} fontSize="10px" color={mutedColor}>
                      <Flex alignItems="center" gap={1}>
                        <Box w="7px" h="7px" borderRadius="2px" bg={isDone ? "#1F8A42" : "#007AFF"} />
                        <span>Have</span>
                      </Flex>
                      <Flex alignItems="center" gap={1}>
                        <Box w="7px" h="7px" borderRadius="2px" bg="#F59E0B" />
                        <span>Downloading</span>
                      </Flex>
                      <Flex alignItems="center" gap={1}>
                        <Box w="7px" h="7px" borderRadius="2px" border="1px solid" borderColor={borderColor} />
                        <span>Missing</span>
                      </Flex>
                    </Flex>
                  </Flex>
                  <Box
                    bg={itemBg}
                    border="1px solid"
                    borderColor={borderColor}
                    borderRadius="6px"
                    overflow="hidden"
                    h="14px"
                  >
                    <svg
                      width="100%"
                      height="14"
                      viewBox={`0 0 ${pieceBuckets.length} 14`}
                      preserveAspectRatio="none"
                      role="img"
                      aria-label="Piece availability map"
                    >
                      {pieceBuckets.map((color, idx) =>
                        color === "transparent" ? null : (
                          <rect key={idx} x={idx} y={0} width={1.04} height={14} fill={color} />
                        )
                      )}
                    </svg>
                  </Box>
                </Box>
              )}
              <SimpleGrid columns={2} spacing={3} className="tabular-nums">
                <Box>
                  <Text fontSize="xs" color={mutedColor}>Downloaded</Text>
                  <Text fontWeight={600} fontSize="sm">
                    {formatBytes(torrent.downloaded)} / {formatBytes(torrent.total_size)}
                  </Text>
                </Box>
                <Box>
                  <Text fontSize="xs" color={mutedColor}>Uploaded</Text>
                  <Text fontWeight={600} fontSize="sm">{formatBytes(torrent.uploaded)}</Text>
                </Box>
                <Box>
                  <Text fontSize="xs" color={mutedColor}>DL Speed / Limit</Text>
                  <Text fontWeight={600} fontSize="sm">
                    {formatSpeed(torrent.dlspeed)} /{" "}
                    {torrent.dl_limit > 0 ? formatSpeed(torrent.dl_limit) : "Unlimited"}
                  </Text>
                </Box>
                <Box>
                  <Text fontSize="xs" color={mutedColor}>UL Speed / Limit</Text>
                  <Text fontWeight={600} fontSize="sm">
                    {formatSpeed(torrent.upspeed)} /{" "}
                    {torrent.up_limit > 0 ? formatSpeed(torrent.up_limit) : "Unlimited"}
                  </Text>
                </Box>
              </SimpleGrid>
            </Box>

            {/* Ratio + Swarm */}
            <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={3}>
              <Flex bg={cardBg} borderRadius="14px" p={4} alignItems="center" gap={3}>
                <ActivityRing
                  size={64}
                  strokeWidth={8}
                  rings={[{ value: (torrent.ratio || 0) * 100, color: "#007AFF" }]}
                />
                <Box>
                  <Text fontSize="xs" color={mutedColor}>Share Ratio</Text>
                  <Text fontSize="xl" fontWeight={700} className="tabular-nums">
                    {(torrent.ratio || 0).toFixed(2)}
                  </Text>
                  <Text fontSize="xs" color={mutedColor}>
                    {propsData?.pieces_num
                      ? `${propsData.pieces_have}/${propsData.pieces_num} pieces`
                      : "Calculating pieces"}
                  </Text>
                </Box>
              </Flex>
              <Flex bg={cardBg} borderRadius="14px" p={4} flexDirection="column" gap={3} justifyContent="center">
                <SwarmVisualizer
                  label="Seeds"
                  connected={torrent.num_seeds}
                  swarm={torrent.num_complete}
                />
                <SwarmVisualizer
                  label="Peers"
                  connected={torrent.num_leechs}
                  swarm={torrent.num_incomplete}
                />
              </Flex>
            </SimpleGrid>

            {/* Quick Actions */}
            <Flex gap={2} flexWrap="wrap">
              <Button
                size="sm"
                leftIcon={<IoRefresh />}
                isLoading={recheckMut.isLoading}
                onClick={() => recheckMut.mutate()}
              >
                Recheck
              </Button>
              <Button
                size="sm"
                leftIcon={<IoSync />}
                isLoading={reannounceMut.isLoading}
                onClick={() => reannounceMut.mutate()}
              >
                Reannounce
              </Button>
              <Button
                size="sm"
                leftIcon={<IoMagnetOutline />}
                onClick={() => copyText(torrent.magnet_uri || `magnet:?xt=urn:btih:${torrent.hash}`, "Magnet URI")}
              >
                Copy Magnet
              </Button>
              <Button
                size="sm"
                leftIcon={<IoCopyOutline />}
                onClick={() => copyText(torrent.hash, "Infohash")}
              >
                Copy Hash
              </Button>
              <Button
                size="sm"
                leftIcon={<IoPencilOutline />}
                onClick={() => onRename(torrent)}
              >
                Rename
              </Button>
              <Button
                size="sm"
                leftIcon={<IoDownloadOutline />}
                isLoading={exportMut.isLoading}
                onClick={() => exportMut.mutate()}
              >
                Export .torrent
              </Button>
              <Button
                size="sm"
                colorScheme="red"
                variant="outline"
                leftIcon={<IoTrashOutline />}
                onClick={() => onDelete(torrent, false)}
              >
                Delete
              </Button>
            </Flex>

            {/* Queue Priority Quick Controls */}
            <Flex
              bg={cardBg}
              borderRadius="14px"
              px={4}
              py={2.5}
              alignItems="center"
              justifyContent="space-between"
              gap={2}
              flexWrap="wrap"
            >
              <Text fontSize="xs" fontWeight={600} color={mutedColor}>
                Queue Priority
              </Text>
              <Flex gap={1}>
                <Tooltip label="Move to top" hasArrow>
                  <IconButton
                    aria-label="Move to top of queue"
                    icon={<IoArrowUpCircleOutline size={17} />}
                    size="xs"
                    variant="ghost"
                    onClick={() =>
                      TorrClient.topPrio(torrent.hash)
                        .then(() => notifyOk("Moved to top of queue"))
                        .catch(notifyErr)
                    }
                  />
                </Tooltip>
                <Tooltip label="Move up" hasArrow>
                  <IconButton
                    aria-label="Move up in queue"
                    icon={<IoArrowUpOutline size={16} />}
                    size="xs"
                    variant="ghost"
                    onClick={() =>
                      TorrClient.increasePrio(torrent.hash)
                        .then(() => notifyOk("Queue priority increased"))
                        .catch(notifyErr)
                    }
                  />
                </Tooltip>
                <Tooltip label="Move down" hasArrow>
                  <IconButton
                    aria-label="Move down in queue"
                    icon={<IoArrowDownOutline size={16} />}
                    size="xs"
                    variant="ghost"
                    onClick={() =>
                      TorrClient.decreasePrio(torrent.hash)
                        .then(() => notifyOk("Queue priority decreased"))
                        .catch(notifyErr)
                    }
                  />
                </Tooltip>
                <Tooltip label="Move to bottom" hasArrow>
                  <IconButton
                    aria-label="Move to bottom of queue"
                    icon={<IoArrowDownCircleOutline size={17} />}
                    size="xs"
                    variant="ghost"
                    onClick={() =>
                      TorrClient.bottomPrio(torrent.hash)
                        .then(() => notifyOk("Moved to bottom of queue"))
                        .catch(notifyErr)
                    }
                  />
                </Tooltip>
              </Flex>
            </Flex>

            {/* Details */}
            <Box bg={cardBg} borderRadius="14px" p={4} fontSize="xs">
              <Text fontWeight={600} fontSize="sm" mb={2}>Details</Text>
              <Flex flexDirection="column" gap={1.5} wordBreak="break-all">
                <Text><Text as="span" color={mutedColor}>Hash v1: </Text>{torrent.infohash_v1 || torrent.hash}</Text>
                {torrent.infohash_v2 && (
                  <Text><Text as="span" color={mutedColor}>Hash v2: </Text>{torrent.infohash_v2}</Text>
                )}
                <Text><Text as="span" color={mutedColor}>Save Path: </Text>{torrent.save_path || propsData?.save_path || "Unknown"}</Text>
                <Text><Text as="span" color={mutedColor}>Content Path: </Text>{torrent.content_path || "Unknown"}</Text>
                <Text><Text as="span" color={mutedColor}>Piece Size: </Text>{propsData?.piece_size ? formatBytes(propsData.piece_size) : "Unknown"}</Text>
                <Text><Text as="span" color={mutedColor}>Wasted: </Text>{propsData?.total_wasted !== undefined ? formatBytes(propsData.total_wasted) : "0 B"}</Text>
                <Text><Text as="span" color={mutedColor}>Availability: </Text>{torrent.availability !== undefined ? torrent.availability.toFixed(2) : "N/A"}</Text>
                <Text><Text as="span" color={mutedColor}>Connections: </Text>{propsData?.nb_connections !== undefined ? `${propsData.nb_connections} / ${propsData.nb_connections_limit}` : "N/A"}</Text>
                <Text><Text as="span" color={mutedColor}>Added: </Text>{torrent.added_on ? new Date(torrent.added_on * 1000).toLocaleString() : "Unknown"}</Text>
                {propsData?.created_by && (
                  <Text><Text as="span" color={mutedColor}>Created By: </Text>{propsData.created_by}</Text>
                )}
                {propsData?.comment && (
                  <Text><Text as="span" color={mutedColor}>Comment: </Text>{propsData.comment}</Text>
                )}
              </Flex>
            </Box>

            {/* Options Switches */}
            <Box bg={cardBg} borderRadius="14px" p={4}>
              <Text fontWeight={600} fontSize="sm" mb={3}>Transfer Options</Text>
              <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={3}>
                <FormControl display="flex" alignItems="center" justifyContent="space-between">
                  <FormLabel fontSize="sm" mb={0}>Force Start</FormLabel>
                  <Switch
                    isChecked={Boolean(torrent.force_start)}
                    onChange={(e) =>
                      TorrClient.setForceStart(torrent.hash, e.target.checked)
                        .then(() => notifyOk("Force start updated"))
                        .catch(notifyErr)
                    }
                  />
                </FormControl>
                <FormControl display="flex" alignItems="center" justifyContent="space-between">
                  <FormLabel fontSize="sm" mb={0}>Sequential DL</FormLabel>
                  <Switch
                    isChecked={Boolean(torrent.seq_dl)}
                    onChange={() =>
                      TorrClient.toggleSequentialDownload(torrent.hash)
                        .then(() => notifyOk("Sequential download toggled"))
                        .catch(notifyErr)
                    }
                  />
                </FormControl>
                <FormControl display="flex" alignItems="center" justifyContent="space-between">
                  <FormLabel fontSize="sm" mb={0}>First & Last Piece</FormLabel>
                  <Switch
                    isChecked={Boolean(torrent.f_l_piece_prio)}
                    onChange={() =>
                      TorrClient.toggleFirstLastPiecePrio(torrent.hash)
                        .then(() => notifyOk("Piece priority toggled"))
                        .catch(notifyErr)
                    }
                  />
                </FormControl>
                <FormControl display="flex" alignItems="center" justifyContent="space-between">
                  <FormLabel fontSize="sm" mb={0}>Auto Management</FormLabel>
                  <Switch
                    isChecked={Boolean(torrent.auto_tmm)}
                    onChange={(e) =>
                      TorrClient.setAutoManagement(torrent.hash, e.target.checked)
                        .then(() => notifyOk("Auto management updated"))
                        .catch(notifyErr)
                    }
                  />
                </FormControl>
                <FormControl display="flex" alignItems="center" justifyContent="space-between">
                  <FormLabel fontSize="sm" mb={0}>Super Seeding</FormLabel>
                  <Switch
                    isChecked={Boolean(torrent.super_seeding)}
                    onChange={(e) =>
                      TorrClient.setSuperSeeding(torrent.hash, e.target.checked)
                        .then(() => notifyOk("Super seeding updated"))
                        .catch(notifyErr)
                    }
                  />
                </FormControl>
              </SimpleGrid>
            </Box>

            {/* Category & Tags */}
            <Box bg={cardBg} borderRadius="14px" p={4}>
              <Text fontWeight={600} fontSize="sm" mb={3}>Category & Tags</Text>
              <FormControl mb={3}>
                <FormLabel fontSize="xs" color={mutedColor}>Category</FormLabel>
                <Select
                  size="sm"
                  bg={itemBg}
                  value={torrent.category || ""}
                  onChange={(e) =>
                    TorrClient.setTorrentCategory(torrent.hash, e.target.value)
                      .then(() => notifyOk("Category updated"))
                      .catch(notifyErr)
                  }
                >
                  <option value="">No Category</option>
                  {categories.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </FormControl>
              <Flex gap={1.5} flexWrap="wrap" mb={2}>
                {currentTags.length === 0 ? (
                  <Text fontSize="xs" color={mutedColor}>No tags assigned.</Text>
                ) : (
                  currentTags.map((tag) => (
                    <Tag key={tag} size="sm" colorScheme="blue" borderRadius="full">
                      <TagLabel>{tag}</TagLabel>
                      <TagCloseButton
                        aria-label={`Remove tag ${tag}`}
                        onClick={() =>
                          TorrClient.removeTags(torrent.hash, tag)
                            .then(() => notifyOk(`Removed tag ${tag}`))
                            .catch(notifyErr)
                        }
                      />
                    </Tag>
                  ))
                )}
              </Flex>
              <Flex gap={2}>
                <Input
                  size="sm"
                  bg={itemBg}
                  list="iqbit-all-tags-list"
                  placeholder="Add tag..."
                  aria-label="Add tag"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                />
                <datalist id="iqbit-all-tags-list">
                  {allTags.map((t) => (
                    <option key={t} value={t} />
                  ))}
                </datalist>
                <Button
                  size="sm"
                  isDisabled={!tagInput.trim()}
                  onClick={() => {
                    const val = tagInput.trim();
                    TorrClient.addTags(torrent.hash, val)
                      .then(() => {
                        setTagInput("");
                        notifyOk(`Added tag ${val}`);
                      })
                      .catch(notifyErr);
                  }}
                >
                  Add
                </Button>
              </Flex>
            </Box>

            {/* Move Location */}
            <Box bg={cardBg} borderRadius="14px" p={4}>
              <FormControl>
                <FormLabel fontSize="sm" fontWeight={600}>Move Save Location</FormLabel>
                <Flex gap={2}>
                  <Input
                    size="sm"
                    bg={itemBg}
                    value={moveLocation}
                    onChange={(e) => setMoveLocation(e.target.value)}
                    placeholder="/path/to/folder"
                  />
                  <Button
                    size="sm"
                    isDisabled={!moveLocation.trim()}
                    onClick={() =>
                      TorrClient.setLocation(torrent.hash, moveLocation.trim())
                        .then(() => notifyOk("Torrent location updated"))
                        .catch(notifyErr)
                    }
                  >
                    Move
                  </Button>
                </Flex>
              </FormControl>
            </Box>

            {/* Speed & Share Limits */}
            <Box bg={cardBg} borderRadius="14px" p={4}>
              <Text fontWeight={600} fontSize="sm" mb={3}>Limits</Text>
              <SimpleGrid columns={2} spacing={3} mb={3}>
                <FormControl>
                  <FormLabel fontSize="xs" color={mutedColor}>DL Limit (KiB/s, 0 = none)</FormLabel>
                  <Input
                    size="sm"
                    bg={itemBg}
                    type="number"
                    min={0}
                    value={dlLimitKiB}
                    onChange={(e) => setDlLimitKiB(e.target.value)}
                  />
                </FormControl>
                <FormControl>
                  <FormLabel fontSize="xs" color={mutedColor}>UL Limit (KiB/s, 0 = none)</FormLabel>
                  <Input
                    size="sm"
                    bg={itemBg}
                    type="number"
                    min={0}
                    value={ulLimitKiB}
                    onChange={(e) => setUlLimitKiB(e.target.value)}
                  />
                </FormControl>
              </SimpleGrid>
              <Button
                size="sm"
                mb={4}
                onClick={() =>
                  Promise.all([
                    TorrClient.setDownloadLimit(
                      torrent.hash,
                      Math.max(0, Number(dlLimitKiB) || 0) * 1024
                    ),
                    TorrClient.setUploadLimit(
                      torrent.hash,
                      Math.max(0, Number(ulLimitKiB) || 0) * 1024
                    ),
                  ])
                    .then(() => notifyOk("Speed limits updated"))
                    .catch(notifyErr)
                }
              >
                Save Speed Limits
              </Button>
              <Divider borderColor={borderColor} mb={3} />
              <SimpleGrid columns={2} spacing={3} mb={3}>
                <FormControl>
                  <FormLabel fontSize="xs" color={mutedColor}>Ratio (-2 global, -1 none)</FormLabel>
                  <Input
                    size="sm"
                    bg={itemBg}
                    type="number"
                    step="0.1"
                    value={ratioLimit}
                    onChange={(e) => setRatioLimit(e.target.value)}
                  />
                </FormControl>
                <FormControl>
                  <FormLabel fontSize="xs" color={mutedColor}>Seed Min (-2 global, -1 none)</FormLabel>
                  <Input
                    size="sm"
                    bg={itemBg}
                    type="number"
                    value={seedingLimit}
                    onChange={(e) => setSeedingLimit(e.target.value)}
                  />
                </FormControl>
              </SimpleGrid>
              <Button
                size="sm"
                onClick={() =>
                  TorrClient.setShareLimits(
                    torrent.hash,
                    Number(ratioLimit),
                    Number(seedingLimit)
                  )
                    .then(() => notifyOk("Share limits updated"))
                    .catch(notifyErr)
                }
              >
                Save Share Limits
              </Button>
            </Box>
          </Flex>
        )}

        {tab === 1 && (
          <Flex flexDirection="column" gap={3}>
            {filesLoading && (
              <Flex py={8} justifyContent="center" alignItems="center" gap={2}>
                <Spinner size="sm" color="blue.500" />
                <Text fontSize="sm" color={mutedColor}>Loading torrent files...</Text>
              </Flex>
            )}
            {filesError && (
              <Alert status="error" borderRadius="12px">
                <AlertIcon />
                <Box flex={1}>
                  <Text fontSize="sm">Failed to load files.</Text>
                </Box>
                <Button size="sm" onClick={() => refetchFiles()}>Retry</Button>
              </Alert>
            )}
            {!filesLoading && !filesError && (
              <>
                <Flex gap={2} flexWrap="wrap">
                  <Input
                    size="sm"
                    flex={1}
                    minW="140px"
                    placeholder="Filter files..."
                    aria-label="Filter files"
                    value={fileSearch}
                    onChange={(e) => setFileSearch(e.target.value)}
                  />
                  <Button
                    size="sm"
                    onClick={() => {
                      const ids = filteredFiles.map((f) => f.index).join("|");
                      if (ids) setFilePrioMut.mutate({ ids, priority: 1 });
                    }}
                  >
                    Download All
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const ids = filteredFiles.map((f) => f.index).join("|");
                      if (ids) setFilePrioMut.mutate({ ids, priority: 0 });
                    }}
                  >
                    Skip All
                  </Button>
                </Flex>
                {filteredFiles.length === 0 ? (
                  <Text fontSize="sm" color={mutedColor} py={6} textAlign="center">
                    {files && files.length > 0
                      ? "No files match your filter."
                      : "File metadata is not available yet."}
                  </Text>
                ) : (
                  filteredFiles.map((file) => {
                    const isRenaming = renamingFilePath === file.name;
                    return (
                      <Box
                        key={file.index}
                        bg={cardBg}
                        borderRadius="12px"
                        p={3}
                      >
                        {isRenaming ? (
                          <Flex gap={1.5} mb={2} alignItems="center">
                            <Input
                              size="xs"
                              bg={itemBg}
                              value={renameFileVal}
                              aria-label="New file path"
                              onChange={(e) => setRenameFileVal(e.target.value)}
                            />
                            <IconButton
                              aria-label="Save file rename"
                              icon={<IoCheckmarkOutline size={14} />}
                              size="xs"
                              colorScheme="blue"
                              isLoading={renameFileMut.isLoading}
                              isDisabled={!renameFileVal.trim() || renameFileVal.trim() === file.name}
                              onClick={() =>
                                renameFileMut.mutate({
                                  oldPath: file.name,
                                  newPath: renameFileVal.trim(),
                                })
                              }
                            />
                            <IconButton
                              aria-label="Cancel file rename"
                              icon={<IoClose size={14} />}
                              size="xs"
                              variant="ghost"
                              onClick={() => {
                                setRenamingFilePath(null);
                                setRenameFileVal("");
                              }}
                            />
                          </Flex>
                        ) : (
                          <Flex justifyContent="space-between" gap={2} alignItems="flex-start" mb={1.5}>
                            <Text fontSize="xs" fontWeight={500} wordBreak="break-word" flex={1}>
                              {file.name}
                            </Text>
                            <Flex gap={1} alignItems="center" flexShrink={0}>
                              <Tooltip label="Rename file" hasArrow>
                                <IconButton
                                  aria-label={`Rename ${file.name}`}
                                  icon={<IoPencilOutline size={13} />}
                                  size="xs"
                                  variant="ghost"
                                  onClick={() => {
                                    setRenamingFilePath(file.name);
                                    setRenameFileVal(file.name);
                                  }}
                                />
                              </Tooltip>
                              <Select
                                size="xs"
                                w="98px"
                                flexShrink={0}
                                bg={itemBg}
                                aria-label={`Priority for ${file.name}`}
                                value={file.priority}
                                onChange={(e) =>
                                  setFilePrioMut.mutate({
                                    ids: String(file.index),
                                    priority: Number(e.target.value) as 0 | 1 | 6 | 7,
                                  })
                                }
                              >
                                {Object.keys(PRIORITY_LABELS).map((k) => (
                                  <option key={k} value={k}>
                                    {PRIORITY_LABELS[Number(k)]}
                                  </option>
                                ))}
                              </Select>
                            </Flex>
                          </Flex>
                        )}
                        <Flex justifyContent="space-between" fontSize="xs" color={mutedColor} mb={1} className="tabular-nums">
                          <span>{formatBytes(file.size)}</span>
                          <span>{Math.round((file.progress || 0) * 100)}%</span>
                        </Flex>
                        <Progress
                          value={(file.progress || 0) * 100}
                          size="xs"
                          borderRadius="full"
                          colorScheme={file.priority === 0 ? "gray" : file.progress >= 1 ? "green" : "blue"}
                        />
                      </Box>
                    );
                  })
                )}
              </>
            )}
          </Flex>
        )}

        {tab === 2 && (
          <Flex flexDirection="column" gap={3}>
            <Box bg={cardBg} borderRadius="14px" p={3}>
              <FormControl>
                <FormLabel fontSize="xs" fontWeight={600}>Add Trackers (one per line)</FormLabel>
                <Textarea
                  size="sm"
                  bg={itemBg}
                  rows={2}
                  placeholder="https://tracker.example.com/announce"
                  value={newTrackers}
                  onChange={(e) => setNewTrackers(e.target.value)}
                />
              </FormControl>
              <Flex justifyContent="space-between" mt={2}>
                <Button
                  size="sm"
                  variant="ghost"
                  leftIcon={<IoSync />}
                  onClick={() => reannounceMut.mutate()}
                >
                  Reannounce
                </Button>
                <Button
                  size="sm"
                  colorScheme="blue"
                  isLoading={addTrackersMut.isLoading}
                  isDisabled={!newTrackers.trim()}
                  onClick={() => addTrackersMut.mutate()}
                >
                  Add Trackers
                </Button>
              </Flex>
            </Box>

            {trackersLoading && (
              <Flex py={8} justifyContent="center" gap={2}>
                <Spinner size="sm" color="blue.500" />
                <Text fontSize="sm" color={mutedColor}>Loading trackers...</Text>
              </Flex>
            )}
            {trackersError && (
              <Alert status="error" borderRadius="12px">
                <AlertIcon />
                <Text fontSize="sm" flex={1}>Failed to load trackers.</Text>
                <Button size="sm" onClick={() => refetchTrackers()}>Retry</Button>
              </Alert>
            )}
            {!trackersLoading && !trackersError && (trackers || []).length === 0 && (
              <Text fontSize="sm" color={mutedColor} py={6} textAlign="center">
                No trackers registered for this torrent.
              </Text>
            )}
            {(trackers || []).map((tr) => {
              const st = TRACKER_STATUS[tr.status] || { label: "Unknown", scheme: "gray" };
              const isSpecial = tr.url.startsWith("**");
              const isEditing = editingTrackerUrl === tr.url;
              return (
                <Box key={tr.url} bg={cardBg} borderRadius="12px" p={3}>
                  {isEditing ? (
                    <Flex gap={1.5} alignItems="center" mb={1.5}>
                      <Input
                        size="xs"
                        bg={itemBg}
                        value={editTrackerVal}
                        aria-label="Edit tracker URL"
                        onChange={(e) => setEditTrackerVal(e.target.value)}
                      />
                      <IconButton
                        aria-label="Save tracker URL"
                        icon={<IoCheckmarkOutline size={14} />}
                        size="xs"
                        colorScheme="blue"
                        isLoading={editTrackerMut.isLoading}
                        isDisabled={!editTrackerVal.trim() || editTrackerVal.trim() === tr.url}
                        onClick={() =>
                          editTrackerMut.mutate({
                            origUrl: tr.url,
                            newUrl: editTrackerVal.trim(),
                          })
                        }
                      />
                      <IconButton
                        aria-label="Cancel edit tracker"
                        icon={<IoClose size={14} />}
                        size="xs"
                        variant="ghost"
                        onClick={() => {
                          setEditingTrackerUrl(null);
                          setEditTrackerVal("");
                        }}
                      />
                    </Flex>
                  ) : (
                    <Flex justifyContent="space-between" alignItems="center" gap={2} mb={1}>
                      <Flex alignItems="center" gap={2} minW={0}>
                        <Badge colorScheme={st.scheme} fontSize="10px" borderRadius="6px">
                          {st.label}
                        </Badge>
                        <Text fontSize="xs" fontWeight={600} noOfLines={1} wordBreak="break-all">
                          {tr.url}
                        </Text>
                      </Flex>
                      {!isSpecial && (
                        <Flex gap={0.5} flexShrink={0}>
                          <Tooltip label="Edit tracker URL" hasArrow>
                            <IconButton
                              aria-label={`Edit tracker ${tr.url}`}
                              icon={<IoPencilOutline size={14} />}
                              size="xs"
                              variant="ghost"
                              onClick={() => {
                                setEditingTrackerUrl(tr.url);
                                setEditTrackerVal(tr.url);
                              }}
                            />
                          </Tooltip>
                          <Tooltip label="Remove tracker" hasArrow>
                            <IconButton
                              aria-label={`Remove tracker ${tr.url}`}
                              icon={<IoTrashOutline size={15} />}
                              size="xs"
                              variant="ghost"
                              colorScheme="red"
                              onClick={() => removeTrackerMut.mutate(tr.url)}
                            />
                          </Tooltip>
                        </Flex>
                      )}
                    </Flex>
                  )}
                  <Text fontSize="xs" color={mutedColor} className="tabular-nums">
                    Tier {tr.tier} | Seeds {Math.max(0, tr.num_seeds)} | Peers {Math.max(0, tr.num_peers)}
                  </Text>
                  {tr.msg && (
                    <Text fontSize="xs" color={mutedColor} mt={1}>
                      {tr.msg}
                    </Text>
                  )}
                </Box>
              );
            })}

            <Box bg={cardBg} borderRadius="14px" p={3} mt={1}>
              <Text fontSize="xs" fontWeight={600} mb={2}>
                HTTP Sources (Web Seeds)
              </Text>
              {!webSeeds || webSeeds.length === 0 ? (
                <Text fontSize="xs" color={mutedColor}>
                  No HTTP web seeds configured.
                </Text>
              ) : (
                <Flex flexDirection="column" gap={1.5}>
                  {webSeeds.map((ws) => (
                    <Flex
                      key={ws.url}
                      bg={itemBg}
                      borderRadius="8px"
                      px={2.5}
                      py={1.5}
                      alignItems="center"
                      justifyContent="space-between"
                      gap={2}
                    >
                      <Text fontSize="xs" wordBreak="break-all" flex={1}>
                        {ws.url}
                      </Text>
                      <IconButton
                        aria-label={`Copy web seed ${ws.url}`}
                        icon={<IoCopyOutline size={13} />}
                        size="xs"
                        variant="ghost"
                        onClick={() => copyText(ws.url, "Web Seed URL")}
                      />
                    </Flex>
                  ))}
                </Flex>
              )}
            </Box>
          </Flex>
        )}

        {tab === 3 && (
          <Flex flexDirection="column" gap={3}>
            <Box bg={cardBg} borderRadius="14px" p={3}>
              <FormControl>
                <FormLabel fontSize="xs" fontWeight={600}>Add Peers (IP:port, one per line)</FormLabel>
                <Flex gap={2}>
                  <Input
                    size="sm"
                    bg={itemBg}
                    placeholder="203.0.113.10:51413"
                    value={newPeers}
                    onChange={(e) => setNewPeers(e.target.value)}
                  />
                  <Button
                    size="sm"
                    colorScheme="blue"
                    isLoading={addPeersMut.isLoading}
                    isDisabled={!newPeers.trim()}
                    onClick={() => addPeersMut.mutate()}
                  >
                    Add
                  </Button>
                </Flex>
              </FormControl>
            </Box>

            {peersLoading && (
              <Flex py={8} justifyContent="center" gap={2}>
                <Spinner size="sm" color="blue.500" />
                <Text fontSize="sm" color={mutedColor}>Loading peers...</Text>
              </Flex>
            )}
            {peersError && (
              <Alert status="error" borderRadius="12px">
                <AlertIcon />
                <Text fontSize="sm" flex={1}>Failed to load peers.</Text>
                <Button size="sm" onClick={() => refetchPeers()}>Retry</Button>
              </Alert>
            )}
            {!peersLoading && !peersError && peerList.length === 0 && (
              <Text fontSize="sm" color={mutedColor} py={6} textAlign="center">
                No peers currently connected.
              </Text>
            )}
            {peerList.map(({ key, peer }) => (
              <Box key={key} bg={cardBg} borderRadius="12px" p={3}>
                <Flex justifyContent="space-between" alignItems="center" mb={1} gap={2}>
                  <Text fontSize="xs" fontWeight={600} className="tabular-nums" flex={1}>
                    {peer.ip}:{peer.port}
                    {peer.country_code ? ` (${peer.country_code.toUpperCase()})` : ""}
                  </Text>
                  <Flex alignItems="center" gap={1.5} flexShrink={0}>
                    <Text fontSize="xs" color={mutedColor} className="tabular-nums">
                      {Math.round((peer.progress || 0) * 100)}%
                    </Text>
                    <Tooltip label="Ban peer globally" hasArrow>
                      <IconButton
                        aria-label={`Ban peer ${peer.ip}:${peer.port}`}
                        icon={<IoBanOutline size={14} />}
                        size="xs"
                        variant="ghost"
                        colorScheme="red"
                        isLoading={banPeerMut.isLoading}
                        onClick={() => banPeerMut.mutate(`${peer.ip}:${peer.port}`)}
                      />
                    </Tooltip>
                  </Flex>
                </Flex>
                <Text fontSize="xs" color={mutedColor} noOfLines={1} mb={1}>
                  {peer.client || "Unknown client"}
                  {peer.flags ? ` | ${peer.flags}` : ""}
                </Text>
                <Flex justifyContent="space-between" fontSize="xs" className="tabular-nums">
                  <Text color="blue.500">DL {formatSpeed(peer.dl_speed)}</Text>
                  <Text color="green.500">UL {formatSpeed(peer.up_speed)}</Text>
                </Flex>
              </Box>
            ))}
          </Flex>
        )}
      </Box>
    </Flex>
  );
};

export default TorrentInspector;
