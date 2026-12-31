import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  AlertDescription,
  AlertIcon,
  AlertTitle,
  Badge,
  Box,
  Button,
  Checkbox,
  Divider,
  Flex,
  FormControl,
  FormErrorMessage,
  FormLabel,
  Heading,
  IconButton,
  Input,
  InputGroup,
  InputLeftElement,
  InputRightElement,
  Select,
  SimpleGrid,
  Switch,
  Tag,
  TagCloseButton,
  TagLabel,
  Text,
  Textarea,
  Tooltip,
  useColorModeValue,
  useDisclosure,
  useToast,
  VStack,
} from "@chakra-ui/react";
import {
  IoAdd,
  IoArrowDown,
  IoArrowDownCircleOutline,
  IoArrowUp,
  IoArrowUpCircleOutline,
  IoCheckmarkDone,
  IoClose,
  IoDocumentAttachOutline,
  IoFlashOutline,
  IoFolderOpenOutline,
  IoGridOutline,
  IoListOutline,
  IoPause,
  IoPlay,
  IoPricetagsOutline,
  IoRefresh,
  IoSearch,
  IoSpeedometer,
  IoSpeedometerOutline,
  IoSwapVertical,
  IoSyncOutline,
  IoTrashOutline,
} from "react-icons/io5";
import { useMutation, useQuery } from "react-query";
import { useLocation, useNavigate } from "react-router-dom";
import { useLocalStorage } from "usehooks-ts";
import PageHeader from "../components/PageHeader";
import TorrentBox, { TorrentLoadingCard } from "../components/TorrentBox";
import TorrentCompactRow from "../components/TorrentCompactRow";
import TorrentInspector from "../components/TorrentInspector";
import IosBottomSheet from "../components/ios/IosBottomSheet";
import { useTransferState } from "../components/TransferStateProvider";
import { TorrClient } from "../utils/TorrClient";
import { TorrSettingContentLayout, TorrTorrentInfo } from "../types";
import stateDictionary, { isTorrentPausedState } from "../utils/StateDictionary";
import { formatBytes, formatSpeed } from "../utils/createETAString";
import { copyToClipboard } from "../utils/clipboard";
import { useResponsiveLayout } from "../utils/screenSize";

const STATUS_GROUPS: Array<{
  key: string;
  label: string;
  match: (t: TorrTorrentInfo) => boolean;
}> = [
  { key: "Show All", label: "All", match: () => true },
  {
    key: "__downloading",
    label: "Downloading",
    match: (t) =>
      ["downloading", "forcedDL", "metaDL", "allocating", "checkingDL", "queuedDL"].indexOf(
        t.state
      ) !== -1,
  },
  {
    key: "__seeding",
    label: "Seeding",
    match: (t) =>
      ["uploading", "forcedUP", "stalledUP", "queuedUP", "checkingUP"].indexOf(
        t.state
      ) !== -1,
  },
  {
    key: "__completed",
    label: "Completed",
    match: (t) => (t.progress || 0) >= 1,
  },
  {
    key: "__paused",
    label: "Paused",
    match: (t) => isTorrentPausedState(t.state),
  },
  {
    key: "__active",
    label: "Active",
    match: (t) => (t.dlspeed || 0) > 0 || (t.upspeed || 0) > 0,
  },
  {
    key: "__stalled",
    label: "Stalled",
    match: (t) => t.state === "stalledDL" || t.state === "stalledUP",
  },
  {
    key: "__error",
    label: "Error",
    match: (t) => t.state === "error" || t.state === "missingFiles",
  },
];

type SortKey =
  | "added_on"
  | "name"
  | "progress"
  | "total_size"
  | "dlspeed"
  | "upspeed"
  | "ratio"
  | "eta"
  | "num_seeds";

const Home = () => {
  const {
    torrents,
    serverState,
    categories,
    tags,
    isLoading,
    isError,
    errorMessage,
    refetchSync,
    toggleAltSpeed,
    isTogglingAltSpeed,
    resumeAll,
    pauseAll,
    addModalDisclosure,
    pendingDropFiles,
    clearPendingDropFiles,
  } = useTransferState();

  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const { isDesktop, isWide } = useResponsiveLayout();

  const surfaceBg = useColorModeValue("#FFFFFF", "#1C1C1E");
  const borderColor = useColorModeValue(
    "rgba(60, 60, 67, 0.14)",
    "rgba(255, 255, 255, 0.12)"
  );
  const mutedColor = useColorModeValue("#5B616E", "#A1A7B3");
  const dropOverlayBg = useColorModeValue(
    "rgba(0, 122, 255, 0.12)",
    "rgba(0, 122, 255, 0.2)"
  );

  // Filters & view state
  const [filterSearch, setFilterSearch] = useLocalStorage("home-filter-search", "");
  const [filterCategory, setFilterCategory] = useLocalStorage(
    "home-filter-category",
    "Show All"
  );
  const [filterTag, setFilterTag] = useLocalStorage("home-filter-tag", "Show All");
  const [filterStatus, setFilterStatus] = useLocalStorage(
    "home-filter-status",
    "Show All"
  );
  const [sortBy, setSortBy] = useLocalStorage<SortKey>("home-sort-by", "added_on");
  const [sortDesc, setSortDesc] = useLocalStorage<boolean>("home-sort-desc", true);
  const [viewMode, setViewMode] = useLocalStorage<"cards" | "compact">(
    "home-view-mode",
    "cards"
  );
  const [visibleCount, setVisibleCount] = useState(60);

  // Pick up tag filter when navigated from Categories & Tags page
  useEffect(() => {
    const state = location.state as { filterTag?: string; filterCategory?: string } | null;
    if (state?.filterTag) {
      setFilterTag(state.filterTag);
      navigate("/", { replace: true, state: null });
    } else if (state?.filterCategory) {
      setFilterCategory(state.filterCategory);
      navigate("/", { replace: true, state: null });
    }
  }, [location.state, navigate, setFilterTag, setFilterCategory]);

  // Selection / bulk mode
  const [bulkMode, setBulkMode] = useState(false);
  const [selectedHashes, setSelectedHashes] = useState<string[]>([]);

  // Inspector
  const [inspectorHash, setInspectorHash] = useState<string | null>(null);
  const inspectorSheet = useDisclosure();
  const inspectedTorrent = inspectorHash ? torrents[inspectorHash] : undefined;

  // Single shared modal states (avoid N modals per torrent row!)
  const [activeTorrent, setActiveTorrent] = useState<TorrTorrentInfo | null>(null);
  const renameDisclosure = useDisclosure();
  const [renameValue, setRenameValue] = useState("");
  const moveDisclosure = useDisclosure();
  const [moveTargetHashes, setMoveTargetHashes] = useState<string[]>([]);
  const [moveValue, setMoveValue] = useState("");
  const limitsDisclosure = useDisclosure();
  const [limitsTarget, setLimitsTarget] = useState<{
    hashes: string[];
    title: string;
  } | null>(null);
  const [limitDlKiB, setLimitDlKiB] = useState("0");
  const [limitUlKiB, setLimitUlKiB] = useState("0");
  const [limitRatio, setLimitRatio] = useState("-2");
  const [limitSeedMin, setLimitSeedMin] = useState("-2");
  const [isSavingLimits, setIsSavingLimits] = useState(false);
  const globalLimitsDisclosure = useDisclosure();
  const [globalDlKiB, setGlobalDlKiB] = useState("0");
  const [globalUlKiB, setGlobalUlKiB] = useState("0");
  const [isSavingGlobalLimits, setIsSavingGlobalLimits] = useState(false);
  const categoryDisclosure = useDisclosure();
  const [categoryValue, setCategoryValue] = useState("");
  const tagsDisclosure = useDisclosure();
  const [tagInput, setTagInput] = useState("");
  const deleteDisclosure = useDisclosure();
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{
    hashes: string[];
    title: string;
    deleteFiles: boolean;
  } | null>(null);
  const bulkCategoryDisclosure = useDisclosure();
  const [bulkCategoryVal, setBulkCategoryVal] = useState("");
  const bulkTagDisclosure = useDisclosure();
  const [bulkTagVal, setBulkTagVal] = useState("");

  // Add Torrent sheet state
  const [textArea, setTextArea] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState("");
  const [draggingOver, setDraggingOver] = useState(false);
  const [pageDragOver, setPageDragOver] = useState(false);
  const [addCategory, setAddCategory] = useState("");
  const [addTags, setAddTags] = useState("");
  const [addSavePath, setAddSavePath] = useState("");
  const [addContentLayout, setAddContentLayout] = useState<TorrSettingContentLayout>("Original");
  const [addAutoTmm, setAddAutoTmm] = useState(false);
  const [addStartPaused, setAddStartPaused] = useState(false);
  const [addSequential, setAddSequential] = useState(false);
  const [addFirstLast, setAddFirstLast] = useState(false);
  const [addSkipCheck, setAddSkipCheck] = useState(false);
  const [addDlLimitKiB, setAddDlLimitKiB] = useState("");
  const [addUpLimitKiB, setAddUpLimitKiB] = useState("");

  const { data: settings } = useQuery("settings-mainpage", TorrClient.getSettings, {
    staleTime: 30000,
  });

  useEffect(() => {
    if (pendingDropFiles.length > 0) {
      setFiles(pendingDropFiles);
      clearPendingDropFiles();
    }
  }, [pendingDropFiles, clearPendingDropFiles]);

  const resetAddForm = () => {
    setTextArea("");
    setFiles([]);
    setFileError("");
    setAddCategory("");
    setAddTags("");
    setAddSavePath("");
    setAddContentLayout("Original");
    setAddAutoTmm(Boolean(settings?.auto_tmm_enabled));
    setAddStartPaused(Boolean(settings?.start_paused_enabled));
    setAddSequential(false);
    setAddFirstLast(false);
    setAddSkipCheck(false);
    setAddDlLimitKiB("");
    setAddUpLimitKiB("");
  };

  const validateAndSelectFiles = (fileList: FileList | File[]) => {
    const valid: File[] = [];
    for (let i = 0; i < fileList.length; i++) {
      const f = fileList[i];
      if (f.name.toLowerCase().endsWith(".torrent")) {
        valid.push(f);
      } else {
        setFileError("Only .torrent files are supported.");
        setDraggingOver(false);
        return;
      }
    }
    setFiles(valid);
    setFileError("");
    setDraggingOver(false);
  };

  const { mutate: attemptAddTorrent, isLoading: attemptAddLoading } = useMutation(
    "addTorrentSubmit",
    async () => {
      const dlLimit =
        addDlLimitKiB && Number(addDlLimitKiB) > 0
          ? Number(addDlLimitKiB) * 1024
          : undefined;
      const upLimit =
        addUpLimitKiB && Number(addUpLimitKiB) > 0
          ? Number(addUpLimitKiB) * 1024
          : undefined;

      return await TorrClient.addTorrent({
        urls: textArea.trim() || undefined,
        files: textArea.trim() ? undefined : files,
        category: addCategory,
        tags: addTags.trim() || undefined,
        savepath: addSavePath.trim() || undefined,
        contentLayout: addContentLayout,
        autoTMM: addAutoTmm,
        paused: addStartPaused,
        stopped: addStartPaused,
        sequentialDownload: addSequential,
        firstLastPiecePrio: addFirstLast,
        skip_checking: addSkipCheck,
        dlLimit,
        upLimit,
      });
    },
    {
      onSuccess: () => {
        toast({ title: "Torrent added", status: "success", duration: 2000 });
        resetAddForm();
        addModalDisclosure.onClose();
        setTimeout(refetchSync, 250);
      },
      onError: (err: any) => {
        toast({
          title: "Failed to add torrent",
          description: err?.message || "Check your magnet link or .torrent file.",
          status: "error",
          duration: 3000,
        });
      },
    }
  );

  const categoryList = useMemo(
    () => Object.values(categories || {}).sort((a, b) => a.name.localeCompare(b.name)),
    [categories]
  );

  const statusCounts = useMemo(() => {
    const list = Object.keys(torrents).map((hash) => torrents[hash]);
    const counts: { [key: string]: number } = {};
    for (let i = 0; i < STATUS_GROUPS.length; i++) {
      const g = STATUS_GROUPS[i];
      let c = 0;
      for (let j = 0; j < list.length; j++) {
        if (g.match(list[j])) c += 1;
      }
      counts[g.key] = c;
    }
    return counts;
  }, [torrents]);

  const filteredTorrents = useMemo(() => {
    const q = filterSearch.trim().toLowerCase();
    const entries = Object.keys(torrents).map((hash) => ({
      hash,
      info: { ...torrents[hash], hash },
    }));
    const statusGroup = STATUS_GROUPS.find((g) => g.key === filterStatus);

    return entries
      .filter(({ info }) => {
        if (filterCategory !== "Show All" && info.category !== filterCategory) {
          return false;
        }
        if (filterStatus !== "Show All") {
          if (statusGroup) {
            if (!statusGroup.match(info)) return false;
          } else if (info.state !== filterStatus) {
            return false;
          }
        }
        if (filterTag !== "Show All") {
          const itemTags = (info.tags || "")
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean);
          if (!itemTags.includes(filterTag)) return false;
        }
        if (q && !(info.name || "").toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        let diff = 0;
        if (sortBy === "name") {
          diff = (a.info.name || "").localeCompare(b.info.name || "");
        } else {
          const av = Number(a.info[sortBy] ?? 0);
          const bv = Number(b.info[sortBy] ?? 0);
          diff = av - bv;
        }
        return sortDesc ? -diff : diff;
      });
  }, [torrents, filterCategory, filterStatus, filterTag, filterSearch, sortBy, sortDesc]);

  const hasFilters =
    filterSearch.trim() !== "" ||
    filterCategory !== "Show All" ||
    filterTag !== "Show All" ||
    filterStatus !== "Show All";

  const resetFilters = () => {
    setFilterSearch("");
    setFilterCategory("Show All");
    setFilterTag("Show All");
    setFilterStatus("Show All");
  };

  const toggleSelect = useCallback((hash: string) => {
    setSelectedHashes((curr) =>
      curr.includes(hash) ? curr.filter((h) => h !== hash) : [...curr, hash]
    );
  }, []);

  const handleInspect = useCallback(
    (torrent: TorrTorrentInfo) => {
      setInspectorHash(torrent.hash);
      if (!isDesktop) {
        inspectorSheet.onOpen();
      }
    },
    [isDesktop, inspectorSheet]
  );

  const handleRename = useCallback(
    (torrent: TorrTorrentInfo) => {
      setActiveTorrent(torrent);
      setRenameValue(torrent.name);
      renameDisclosure.onOpen();
    },
    [renameDisclosure]
  );

  const handleMove = useCallback(
    (torrent: TorrTorrentInfo) => {
      setActiveTorrent(torrent);
      setMoveTargetHashes([torrent.hash]);
      setMoveValue(torrent.save_path || "");
      moveDisclosure.onOpen();
    },
    [moveDisclosure]
  );

  const handleSetLimits = useCallback(
    (torrent: TorrTorrentInfo) => {
      setLimitsTarget({ hashes: [torrent.hash], title: torrent.name });
      setLimitDlKiB(
        torrent.dl_limit > 0 ? String(Math.round(torrent.dl_limit / 1024)) : "0"
      );
      setLimitUlKiB(
        torrent.up_limit > 0 ? String(Math.round(torrent.up_limit / 1024)) : "0"
      );
      setLimitRatio(
        torrent.ratio_limit !== undefined ? String(torrent.ratio_limit) : "-2"
      );
      setLimitSeedMin(
        torrent.seeding_time_limit !== undefined
          ? String(torrent.seeding_time_limit)
          : "-2"
      );
      limitsDisclosure.onOpen();
    },
    [limitsDisclosure]
  );

  const openGlobalLimitsModal = useCallback(() => {
    setGlobalDlKiB(
      serverState.dl_rate_limit && serverState.dl_rate_limit > 0
        ? String(Math.round(serverState.dl_rate_limit / 1024))
        : "0"
    );
    setGlobalUlKiB(
      serverState.up_rate_limit && serverState.up_rate_limit > 0
        ? String(Math.round(serverState.up_rate_limit / 1024))
        : "0"
    );
    globalLimitsDisclosure.onOpen();
  }, [serverState.dl_rate_limit, serverState.up_rate_limit, globalLimitsDisclosure]);

  const handleChangeCategory = useCallback(
    (torrent: TorrTorrentInfo) => {
      setActiveTorrent(torrent);
      setCategoryValue(torrent.category || "");
      categoryDisclosure.onOpen();
    },
    [categoryDisclosure]
  );

  const handleManageTags = useCallback(
    (torrent: TorrTorrentInfo) => {
      setActiveTorrent(torrent);
      setTagInput("");
      tagsDisclosure.onOpen();
    },
    [tagsDisclosure]
  );

  const handleDeletePrompt = useCallback(
    (torrent: TorrTorrentInfo, deleteFiles: boolean) => {
      setDeleteTarget({
        hashes: [torrent.hash],
        title: torrent.name,
        deleteFiles,
      });
      deleteDisclosure.onOpen();
    },
    [deleteDisclosure]
  );

  const handleCopyMagnet = useCallback(
    async (torrent: TorrTorrentInfo) => {
      const ok = await copyToClipboard(
        torrent.magnet_uri || `magnet:?xt=urn:btih:${torrent.hash}`
      );
      if (ok) {
        toast({ title: "Magnet URI copied", status: "success", duration: 1800 });
      } else {
        toast({ title: "Unable to copy magnet URI", status: "error", duration: 2200 });
      }
    },
    [toast]
  );

  const handleCopyHash = useCallback(
    async (torrent: TorrTorrentInfo) => {
      const ok = await copyToClipboard(torrent.hash);
      if (ok) {
        toast({ title: "Infohash copied", status: "success", duration: 1800 });
      } else {
        toast({ title: "Unable to copy infohash", status: "error", duration: 2200 });
      }
    },
    [toast]
  );

  const handleCopyName = useCallback(
    async (torrent: TorrTorrentInfo) => {
      const ok = await copyToClipboard(torrent.name);
      if (ok) {
        toast({ title: "Torrent name copied", status: "success", duration: 1800 });
      } else {
        toast({ title: "Unable to copy torrent name", status: "error", duration: 2200 });
      }
    },
    [toast]
  );

  const handleRunAction = useCallback(
    (label: string, promise: Promise<any>) => {
      promise
        .then(() => {
          toast({ title: label, status: "success", duration: 1800 });
          setTimeout(refetchSync, 200);
        })
        .catch((err: any) => {
          toast({
            title: "Action failed",
            description: err?.message || "Server rejected the request.",
            status: "error",
            duration: 2600,
          });
        });
    },
    [toast, refetchSync]
  );

  const handleExport = useCallback(
    async (torrent: TorrTorrentInfo) => {
      try {
        const blob = await TorrClient.exportTorrent(torrent.hash);
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${torrent.name || torrent.hash}.torrent`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        toast({ title: "Exported .torrent file", status: "success", duration: 1800 });
      } catch (err: any) {
        toast({
          title: "Export failed",
          description: err?.message || "Server did not return a .torrent file.",
          status: "error",
          duration: 2600,
        });
      }
    },
    [toast]
  );

  const confirmDelete = () => {
    if (!deleteTarget || isDeleting) return;
    setIsDeleting(true);
    const joined = deleteTarget.hashes.join("|");
    TorrClient.remove(joined, deleteTarget.deleteFiles)
      .then(() => {
        toast({
          title:
            deleteTarget.hashes.length > 1
              ? `Removed ${deleteTarget.hashes.length} torrents`
              : "Torrent removed",
          status: "success",
          duration: 2000,
        });
        if (inspectorHash && deleteTarget.hashes.includes(inspectorHash)) {
          setInspectorHash(null);
          inspectorSheet.onClose();
        }
        setSelectedHashes((curr) =>
          curr.filter((h) => !deleteTarget.hashes.includes(h))
        );
        deleteDisclosure.onClose();
        setTimeout(refetchSync, 200);
      })
      .catch((err: any) =>
        toast({
          title: "Delete failed",
          description: err?.message || "Try again.",
          status: "error",
          duration: 2600,
        })
      )
      .finally(() => {
        setIsDeleting(false);
      });
  };

  const bulkAction = (label: string, fn: (hashes: string) => Promise<any>) => {
    if (selectedHashes.length === 0) return;
    fn(selectedHashes.join("|"))
      .then(() => {
        toast({ title: `${label} (${selectedHashes.length})`, status: "success", duration: 1800 });
        setTimeout(refetchSync, 200);
      })
      .catch((err: any) =>
        toast({ title: `${label} failed`, description: err?.message, status: "error", duration: 2500 })
      );
  };

  const totalCount = Object.keys(torrents).length;
  const altSpeedOn = Boolean(serverState.use_alt_speed_limits);
  const shownSlice = filteredTorrents.slice(0, visibleCount);
  const showDockedInspector = isDesktop && Boolean(inspectedTorrent);
  const connLabel =
    serverState.connection_status === "connected"
      ? "Connected"
      : serverState.connection_status === "firewalled"
      ? "Firewalled"
      : serverState.connection_status === "disconnected"
      ? "Disconnected"
      : "";
  const liveModalTorrent = activeTorrent ? torrents[activeTorrent.hash] || activeTorrent : null;
  const liveModalTags = (liveModalTorrent?.tags || "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

  return (
    <Box
      position="relative"
      onDragOver={(e) => {
        e.preventDefault();
        if (!addModalDisclosure.isOpen) setPageDragOver(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setPageDragOver(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setPageDragOver(false);
        if (!addModalDisclosure.isOpen && e.dataTransfer.files?.length > 0) {
          validateAndSelectFiles(e.dataTransfer.files);
          addModalDisclosure.onOpen();
        }
      }}
    >
      {pageDragOver && (
        <Flex
          position="fixed"
          inset={4}
          zIndex={1200}
          bg={dropOverlayBg}
          border="3px dashed"
          borderColor="blue.500"
          borderRadius="24px"
          alignItems="center"
          justifyContent="center"
          flexDirection="column"
          gap={2}
          pointerEvents="none"
        >
          <IoDocumentAttachOutline size={48} color="#007AFF" />
          <Heading size="md" color="blue.500">
            Drop .torrent files to add
          </Heading>
        </Flex>
      )}

      <PageHeader
        title="Downloads"
        subtitle={
          [
            totalCount > 0
              ? `${totalCount} ${totalCount === 1 ? "torrent" : "torrents"} in queue`
              : "Manage active and completed transfers",
            connLabel,
            serverState.dht_nodes !== undefined ? `DHT: ${serverState.dht_nodes}` : "",
          ]
            .filter(Boolean)
            .join(" | ")
        }
        buttonLabel="Add Torrent"
        onAddButtonClick={() => {
          resetAddForm();
          addModalDisclosure.onOpen();
        }}
        rightSlot={
          <>
            <Tooltip label="Resume all torrents" hasArrow>
              <IconButton
                aria-label="Resume all torrents"
                icon={<IoPlay size={18} />}
                variant="ghost"
                size="sm"
                minW="40px"
                minH="40px"
                borderRadius="9px"
                onClick={resumeAll}
              />
            </Tooltip>
            <Tooltip label="Pause all torrents" hasArrow>
              <IconButton
                aria-label="Pause all torrents"
                icon={<IoPause size={18} />}
                variant="ghost"
                size="sm"
                minW="40px"
                minH="40px"
                borderRadius="9px"
                onClick={pauseAll}
              />
            </Tooltip>
          </>
        }
      />

      {/* Global Transfer Summary Strip (real metrics only, R-17) */}
      <SimpleGrid
        columns={{ base: 2, md: 4 }}
        spacing={3}
        mb={5}
        className="tabular-nums"
      >
        <Flex
          as="button"
          type="button"
          onClick={openGlobalLimitsModal}
          aria-label="Configure global download speed limit"
          bg={surfaceBg}
          border="1px solid"
          borderColor={borderColor}
          borderRadius="14px"
          p={3.5}
          flexDirection="column"
          alignItems="flex-start"
          textAlign="left"
          _hover={{ borderColor: "blue.500" }}
          transition="border-color 150ms ease"
        >
          <Flex alignItems="center" gap={1.5} color={mutedColor} fontSize="xs" fontWeight={600} mb={1}>
            <IoArrowDown size={14} color="#007AFF" aria-hidden="true" />
            <span>Download</span>
          </Flex>
          <Text fontSize="lg" fontWeight={700}>
            {formatSpeed(serverState.dl_info_speed)}
          </Text>
          <Text fontSize="11px" color={mutedColor} mt={0.5}>
            {serverState.dl_rate_limit && serverState.dl_rate_limit > 0
              ? `Limit: ${formatSpeed(serverState.dl_rate_limit)}`
              : "Click to set limit"}
          </Text>
        </Flex>
        <Flex
          as="button"
          type="button"
          onClick={openGlobalLimitsModal}
          aria-label="Configure global upload speed limit"
          bg={surfaceBg}
          border="1px solid"
          borderColor={borderColor}
          borderRadius="14px"
          p={3.5}
          flexDirection="column"
          alignItems="flex-start"
          textAlign="left"
          _hover={{ borderColor: "blue.500" }}
          transition="border-color 150ms ease"
        >
          <Flex alignItems="center" gap={1.5} color={mutedColor} fontSize="xs" fontWeight={600} mb={1}>
            <IoArrowUp size={14} color="#1F8A42" aria-hidden="true" />
            <span>Upload</span>
          </Flex>
          <Text fontSize="lg" fontWeight={700}>
            {formatSpeed(serverState.up_info_speed)}
          </Text>
          <Text fontSize="11px" color={mutedColor} mt={0.5}>
            {serverState.up_rate_limit && serverState.up_rate_limit > 0
              ? `Limit: ${formatSpeed(serverState.up_rate_limit)}`
              : "Click to set limit"}
          </Text>
        </Flex>
        <Box
          bg={surfaceBg}
          border="1px solid"
          borderColor={borderColor}
          borderRadius="14px"
          p={3.5}
        >
          <Text color={mutedColor} fontSize="xs" fontWeight={600} mb={1}>
            Free Space
          </Text>
          <Text fontSize="lg" fontWeight={700}>
            {serverState.free_space_on_disk !== undefined
              ? formatBytes(serverState.free_space_on_disk)
              : "N/A"}
          </Text>
        </Box>
        <Flex
          as="button"
          type="button"
          aria-pressed={altSpeedOn}
          aria-label="Toggle alternative speed limits"
          onClick={toggleAltSpeed}
          disabled={isTogglingAltSpeed}
          bg={altSpeedOn ? "orange.500" : surfaceBg}
          color={altSpeedOn ? "white" : undefined}
          border="1px solid"
          borderColor={altSpeedOn ? "orange.500" : borderColor}
          borderRadius="14px"
          p={3.5}
          flexDirection="column"
          alignItems="flex-start"
          justifyContent="center"
          textAlign="left"
          transition="background-color 150ms ease, border-color 150ms ease"
        >
          <Flex alignItems="center" gap={1.5} fontSize="xs" fontWeight={600} opacity={altSpeedOn ? 0.95 : 0.72} mb={1}>
            {altSpeedOn ? <IoSpeedometer size={14} /> : <IoSpeedometerOutline size={14} />}
            <span>Alt Speed Limit</span>
          </Flex>
          <Text fontSize="lg" fontWeight={700}>
            {altSpeedOn ? "Active" : "Standard"}
          </Text>
        </Flex>
      </SimpleGrid>

      {/* Main Split Grid: List + Docked Inspector on Desktop */}
      <Box
        display="grid"
        gridTemplateColumns={showDockedInspector ? "minmax(0, 1fr) 430px" : "minmax(0, 1fr)"}
        gap={5}
        alignItems="start"
      >
        <Box minW={0}>
          {/* Quick Status Filter Pills */}
          <Flex
            gap={2}
            mb={3}
            overflowX="auto"
            pb={0.5}
            className="no-scrollbar"
            role="group"
            aria-label="Quick status filters"
          >
            {STATUS_GROUPS.map((group) => {
              const active = filterStatus === group.key;
              return (
                <Button
                  key={group.key}
                  size="xs"
                  flexShrink={0}
                  borderRadius="full"
                  px={3}
                  variant={active ? "solid" : "outline"}
                  colorScheme={active ? "blue" : "gray"}
                  aria-pressed={active}
                  onClick={() => setFilterStatus(group.key)}
                  className="tabular-nums"
                >
                  {group.label} ({statusCounts[group.key] || 0})
                </Button>
              );
            })}
          </Flex>

          {/* Search / Filter / Sort / View Controls */}
          <Box
            bg={surfaceBg}
            border="1px solid"
            borderColor={borderColor}
            borderRadius="16px"
            p={3}
            mb={4}
          >
            <Flex gap={2.5} flexWrap="wrap" alignItems="center">
              <InputGroup flex={1} minW={{ base: "100%", sm: "200px" }} size="md">
                <InputLeftElement pointerEvents="none" color={mutedColor}>
                  <IoSearch size={17} aria-hidden="true" />
                </InputLeftElement>
                <Input
                  placeholder="Search torrents..."
                  aria-label="Search torrents"
                  value={filterSearch}
                  onChange={(e) => setFilterSearch(e.target.value)}
                  borderRadius="10px"
                />
                {filterSearch && (
                  <InputRightElement>
                    <IconButton
                      aria-label="Clear search"
                      icon={<IoClose size={16} />}
                      size="xs"
                      variant="ghost"
                      onClick={() => setFilterSearch("")}
                    />
                  </InputRightElement>
                )}
              </InputGroup>

              <Select
                size="md"
                w={{ base: "calc(50% - 5px)", sm: "155px" }}
                aria-label="Filter by status"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                borderRadius="10px"
              >
                {STATUS_GROUPS.map((group) => (
                  <option key={group.key} value={group.key}>
                    {group.key === "Show All" ? "All States" : `${group.label} (Group)`}
                  </option>
                ))}
                {Object.keys(stateDictionary).map((key) => (
                  <option key={key} value={key}>
                    {stateDictionary[key as keyof typeof stateDictionary].short}
                  </option>
                ))}
              </Select>

              <Select
                size="md"
                w={{ base: "calc(50% - 5px)", sm: "172px" }}
                aria-label="Filter by category"
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                borderRadius="10px"
              >
                <option value="Show All">All Categories</option>
                {categoryList.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </Select>

              {tags.length > 0 && (
                <Select
                  size="md"
                  w={{ base: "calc(50% - 5px)", sm: "145px" }}
                  aria-label="Filter by tag"
                  value={filterTag}
                  onChange={(e) => setFilterTag(e.target.value)}
                  borderRadius="10px"
                >
                  <option value="Show All">All Tags</option>
                  {tags.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </Select>
              )}

              <Flex gap={1.5} alignItems="center" flexGrow={{ base: 1, lg: 0 }}>
                <Select
                  size="md"
                  flex={1}
                  minW="130px"
                  aria-label="Sort torrents by"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortKey)}
                  borderRadius="10px"
                >
                  <option value="added_on">Date Added</option>
                  <option value="name">Name</option>
                  <option value="progress">Progress</option>
                  <option value="total_size">Size</option>
                  <option value="dlspeed">DL Speed</option>
                  <option value="upspeed">UL Speed</option>
                  <option value="ratio">Ratio</option>
                  <option value="eta">ETA</option>
                  <option value="num_seeds">Seeds</option>
                </Select>
                <Tooltip label={sortDesc ? "Descending (click for ascending)" : "Ascending (click for descending)"} hasArrow>
                  <IconButton
                    aria-label="Toggle sort direction"
                    icon={<IoSwapVertical size={17} />}
                    size="md"
                    variant="outline"
                    borderRadius="10px"
                    onClick={() => setSortDesc((d) => !d)}
                  />
                </Tooltip>
                <Tooltip label={bulkMode ? "Exit bulk select" : "Select multiple torrents"} hasArrow>
                  <IconButton
                    aria-label="Toggle bulk select mode"
                    aria-pressed={bulkMode}
                    icon={<IoCheckmarkDone size={18} />}
                    size="md"
                    variant={bulkMode ? "solid" : "outline"}
                    colorScheme={bulkMode ? "blue" : "gray"}
                    borderRadius="10px"
                    onClick={() => {
                      setBulkMode((b) => !b);
                      if (bulkMode) setSelectedHashes([]);
                    }}
                  />
                </Tooltip>
                <Tooltip label={viewMode === "cards" ? "Switch to compact list" : "Switch to card view"} hasArrow>
                  <IconButton
                    aria-label={viewMode === "cards" ? "Compact list view" : "Card view"}
                    icon={viewMode === "cards" ? <IoListOutline size={18} /> : <IoGridOutline size={18} />}
                    size="md"
                    variant="outline"
                    borderRadius="10px"
                    onClick={() => setViewMode((v) => (v === "cards" ? "compact" : "cards"))}
                  />
                </Tooltip>
              </Flex>
            </Flex>

            {hasFilters && (
              <Flex justifyContent="space-between" alignItems="center" mt={2.5} pt={2.5} borderTop="1px solid" borderColor={borderColor}>
                <Text fontSize="xs" color={mutedColor}>
                  Showing {filteredTorrents.length} of {totalCount} torrents
                </Text>
                <Button size="xs" variant="ghost" colorScheme="blue" onClick={resetFilters}>
                  Reset Filters
                </Button>
              </Flex>
            )}
          </Box>

          {/* Bulk Action Toolbar */}
          {(bulkMode || selectedHashes.length > 0) && (
            <Flex
              bg={surfaceBg}
              border="1px solid"
              borderColor="blue.500"
              borderRadius="14px"
              p={3}
              mb={4}
              alignItems="center"
              justifyContent="space-between"
              gap={2}
              flexWrap="wrap"
            >
              <Flex alignItems="center" gap={3}>
                <Checkbox
                  isChecked={
                    filteredTorrents.length > 0 &&
                    selectedHashes.length === filteredTorrents.length
                  }
                  isIndeterminate={
                    selectedHashes.length > 0 &&
                    selectedHashes.length < filteredTorrents.length
                  }
                  onChange={(e) =>
                    setSelectedHashes(
                      e.target.checked ? filteredTorrents.map((t) => t.hash) : []
                    )
                  }
                >
                  <Text fontSize="sm" fontWeight={600}>
                    {selectedHashes.length} selected
                  </Text>
                </Checkbox>
              </Flex>
              <Flex gap={1.5} flexWrap="wrap">
                <Button
                  size="sm"
                  leftIcon={<IoPlay size={14} />}
                  isDisabled={selectedHashes.length === 0}
                  onClick={() => bulkAction("Resumed", TorrClient.resume)}
                >
                  Resume
                </Button>
                <Button
                  size="sm"
                  leftIcon={<IoPause size={14} />}
                  isDisabled={selectedHashes.length === 0}
                  onClick={() => bulkAction("Paused", TorrClient.pause)}
                >
                  Pause
                </Button>
                <Button
                  size="sm"
                  leftIcon={<IoFlashOutline size={14} />}
                  isDisabled={selectedHashes.length === 0}
                  onClick={() =>
                    bulkAction("Force started", (h) => TorrClient.setForceStart(h, true))
                  }
                >
                  Force Start
                </Button>
                <Button
                  size="sm"
                  leftIcon={<IoRefresh size={14} />}
                  isDisabled={selectedHashes.length === 0}
                  onClick={() => bulkAction("Rechecked", TorrClient.recheck)}
                >
                  Recheck
                </Button>
                <Button
                  size="sm"
                  leftIcon={<IoSyncOutline size={14} />}
                  isDisabled={selectedHashes.length === 0}
                  onClick={() => bulkAction("Reannounced", TorrClient.reannounce)}
                >
                  Reannounce
                </Button>
                <Button
                  size="sm"
                  leftIcon={<IoArrowUpCircleOutline size={14} />}
                  isDisabled={selectedHashes.length === 0}
                  onClick={() => bulkAction("Moved to top", TorrClient.topPrio)}
                >
                  Top Prio
                </Button>
                <Button
                  size="sm"
                  leftIcon={<IoArrowDownCircleOutline size={14} />}
                  isDisabled={selectedHashes.length === 0}
                  onClick={() => bulkAction("Moved to bottom", TorrClient.bottomPrio)}
                >
                  Bottom Prio
                </Button>
                <Button
                  size="sm"
                  leftIcon={<IoFolderOpenOutline size={14} />}
                  isDisabled={selectedHashes.length === 0}
                  onClick={() => {
                    setMoveTargetHashes(selectedHashes.slice());
                    setMoveValue("");
                    moveDisclosure.onOpen();
                  }}
                >
                  Move
                </Button>
                <Button
                  size="sm"
                  leftIcon={<IoSpeedometerOutline size={14} />}
                  isDisabled={selectedHashes.length === 0}
                  onClick={() => {
                    setLimitsTarget({
                      hashes: selectedHashes.slice(),
                      title: `${selectedHashes.length} selected torrents`,
                    });
                    setLimitDlKiB("0");
                    setLimitUlKiB("0");
                    setLimitRatio("-2");
                    setLimitSeedMin("-2");
                    limitsDisclosure.onOpen();
                  }}
                >
                  Limits
                </Button>
                <Button
                  size="sm"
                  leftIcon={<IoPricetagsOutline size={14} />}
                  isDisabled={selectedHashes.length === 0}
                  onClick={() => {
                    setBulkCategoryVal("");
                    bulkCategoryDisclosure.onOpen();
                  }}
                >
                  Category
                </Button>
                <Button
                  size="sm"
                  isDisabled={selectedHashes.length === 0}
                  onClick={() => {
                    setBulkTagVal("");
                    bulkTagDisclosure.onOpen();
                  }}
                >
                  Add Tag
                </Button>
                <Button
                  size="sm"
                  colorScheme="red"
                  variant="outline"
                  leftIcon={<IoTrashOutline size={14} />}
                  isDisabled={selectedHashes.length === 0}
                  onClick={() => {
                    setDeleteTarget({
                      hashes: selectedHashes.slice(),
                      title: `${selectedHashes.length} selected torrents`,
                      deleteFiles: false,
                    });
                    deleteDisclosure.onOpen();
                  }}
                >
                  Delete
                </Button>
              </Flex>
            </Flex>
          )}

          {/* Error State (R-27) */}
          {isError && (
            <Alert status="error" borderRadius="14px" mb={4}>
              <AlertIcon />
              <Box flex={1}>
                <AlertTitle fontSize="sm">Connection Error</AlertTitle>
                <AlertDescription fontSize="xs">{errorMessage}</AlertDescription>
              </Box>
              <Button size="sm" onClick={refetchSync}>
                Retry
              </Button>
            </Alert>
          )}

          {/* Loading State (R-27) */}
          {isLoading && totalCount === 0 && !isError && (
            <SimpleGrid columns={{ base: 1, lg: isWide && !showDockedInspector ? 2 : 1 }} spacing={3}>
              {[0, 1, 2, 3, 4, 5].map((k) => (
                <TorrentLoadingCard key={k} />
              ))}
            </SimpleGrid>
          )}

          {/* Empty Queue State (R-27) */}
          {!isLoading && !isError && totalCount === 0 && (
            <Flex
              bg={surfaceBg}
              border="1px solid"
              borderColor={borderColor}
              borderRadius="18px"
              p={10}
              flexDirection="column"
              alignItems="center"
              textAlign="center"
              gap={3}
            >
              <Heading size="md">No torrents in queue</Heading>
              <Text fontSize="sm" color={mutedColor} maxW="420px">
                Add a magnet link, upload or drop a .torrent file anywhere on this page, or create a new torrent from local files or server paths.
              </Text>
              <Flex gap={3} mt={2} flexWrap="wrap" justifyContent="center">
                <Button
                  colorScheme="blue"
                  leftIcon={<IoAdd size={18} />}
                  onClick={() => {
                    resetAddForm();
                    addModalDisclosure.onOpen();
                  }}
                >
                  Add Torrent
                </Button>
                <Button variant="outline" onClick={() => navigate("/create")}>
                  Open Torrent Creator
                </Button>
              </Flex>
            </Flex>
          )}

          {/* Filtered Empty State (R-27) */}
          {!isLoading && totalCount > 0 && filteredTorrents.length === 0 && (
            <Flex
              bg={surfaceBg}
              border="1px solid"
              borderColor={borderColor}
              borderRadius="18px"
              p={10}
              flexDirection="column"
              alignItems="center"
              textAlign="center"
              gap={3}
            >
              <Heading size="md">No matching torrents</Heading>
              <Text fontSize="sm" color={mutedColor}>
                Your current search or filter settings hid all {totalCount} torrents.
              </Text>
              <Button colorScheme="blue" onClick={resetFilters}>
                Reset Filters
              </Button>
            </Flex>
          )}

          {/* Cards or Compact View */}
          {shownSlice.length > 0 &&
            (viewMode === "compact" ? (
              <Box
                bg={surfaceBg}
                border="1px solid"
                borderColor={borderColor}
                borderRadius="16px"
                overflow="hidden"
              >
                {shownSlice.map(({ hash, info }) => (
                  <TorrentCompactRow
                    key={hash}
                    hash={hash}
                    torrentData={info}
                    isSelected={selectedHashes.includes(hash)}
                    onToggleSelect={bulkMode || selectedHashes.length > 0 ? toggleSelect : undefined}
                    isActiveInspector={inspectorHash === hash}
                    onInspect={handleInspect}
                    onRename={handleRename}
                    onDelete={handleDeletePrompt}
                    onChangeCategory={handleChangeCategory}
                    onManageTags={handleManageTags}
                    onMoveLocation={handleMove}
                    onSetLimits={handleSetLimits}
                    onCopyMagnet={handleCopyMagnet}
                    onCopyHash={handleCopyHash}
                    onCopyName={handleCopyName}
                    onExport={handleExport}
                    onRunAction={handleRunAction}
                    onSync={refetchSync}
                  />
                ))}
              </Box>
            ) : (
              <SimpleGrid
                columns={{
                  base: 1,
                  xl: isWide && !showDockedInspector ? 2 : 1,
                }}
                spacing={3}
              >
                {shownSlice.map(({ hash, info }) => (
                  <TorrentBox
                    key={hash}
                    hash={hash}
                    torrentData={info}
                    bulkMode={bulkMode}
                    isSelected={selectedHashes.includes(hash)}
                    onToggleSelect={toggleSelect}
                    isActiveInspector={inspectorHash === hash}
                    onInspect={handleInspect}
                    onRename={handleRename}
                    onDelete={handleDeletePrompt}
                    onChangeCategory={handleChangeCategory}
                    onManageTags={handleManageTags}
                    onMoveLocation={handleMove}
                    onSetLimits={handleSetLimits}
                    onCopyMagnet={handleCopyMagnet}
                    onCopyHash={handleCopyHash}
                    onCopyName={handleCopyName}
                    onExport={handleExport}
                    onRunAction={handleRunAction}
                    onSync={refetchSync}
                  />
                ))}
              </SimpleGrid>
            ))}

          {filteredTorrents.length > visibleCount && (
            <Flex justifyContent="center" mt={4} gap={2}>
              <Button
                variant="outline"
                onClick={() => setVisibleCount((c) => c + 60)}
              >
                Show 60 More ({filteredTorrents.length - visibleCount} remaining)
              </Button>
              <Button
                variant="ghost"
                onClick={() => setVisibleCount(filteredTorrents.length)}
              >
                Show All
              </Button>
            </Flex>
          )}
        </Box>

        {/* Docked Desktop Inspector */}
        {showDockedInspector && inspectedTorrent && (
          <Box
            bg={surfaceBg}
            border="1px solid"
            borderColor={borderColor}
            borderRadius="18px"
            p={4}
            position="sticky"
            top="20px"
            maxH="calc(100dvh - 40px)"
            display="flex"
            flexDirection="column"
            overflow="hidden"
            className="iqbit-panel-enter"
          >
            <TorrentInspector
              torrent={inspectedTorrent}
              categories={categoryList}
              allTags={tags}
              onClose={() => setInspectorHash(null)}
              onSync={refetchSync}
              onRename={handleRename}
              onDelete={handleDeletePrompt}
            />
          </Box>
        )}
      </Box>

      {/* Mobile & Tablet Inspector Sheet */}
      {!isDesktop && inspectedTorrent && (
        <IosBottomSheet
          title="Torrent Inspector"
          disclosure={inspectorSheet}
          modalProps={{ size: "2xl" }}
        >
          <TorrentInspector
            torrent={inspectedTorrent}
            categories={categoryList}
            allTags={tags}
            onClose={inspectorSheet.onClose}
            onSync={refetchSync}
            onRename={handleRename}
            onDelete={handleDeletePrompt}
          />
        </IosBottomSheet>
      )}

      {/* Add Torrent Sheet */}
      <IosBottomSheet
        title="Add Torrent"
        disclosure={addModalDisclosure}
        modalProps={{ size: "xl" }}
      >
        <VStack spacing={4} align="stretch">
          <FormControl isDisabled={files.length > 0}>
            <FormLabel fontSize="sm">Magnet Links / HTTP URLs (one per line)</FormLabel>
            <Textarea
              rows={3}
              placeholder="magnet:?xt=urn:btih:..."
              value={textArea}
              onChange={(e) => setTextArea(e.target.value)}
            />
          </FormControl>

          <FormControl isDisabled={Boolean(textArea.trim())} isInvalid={Boolean(fileError)}>
            <Flex justifyContent="space-between" alignItems="center" mb={1.5}>
              <FormLabel fontSize="sm" mb={0}>Or upload .torrent files</FormLabel>
              {files.length > 0 && (
                <Button size="xs" variant="ghost" colorScheme="blue" onClick={() => setFiles([])}>
                  Clear
                </Button>
              )}
            </Flex>
            <Flex
              direction="column"
              alignItems="center"
              justifyContent="center"
              position="relative"
              border="2px dashed"
              borderColor={files.length > 0 ? "green.500" : draggingOver ? "blue.500" : borderColor}
              borderRadius="14px"
              p={5}
              opacity={textArea.trim() ? 0.5 : 1}
              transition="border-color 150ms ease"
            >
              <IoDocumentAttachOutline size={32} aria-hidden="true" />
              <Text fontSize="sm" fontWeight={600} mt={2} textAlign="center">
                {draggingOver
                  ? "Drop files here"
                  : files.length > 0
                  ? files.length === 1
                    ? files[0].name
                    : `${files.length} .torrent files selected`
                  : "Click to choose or drag .torrent files"}
              </Text>
              <Input
                type="file"
                accept=".torrent"
                multiple
                aria-label="Choose .torrent files"
                onDragEnter={() => {
                  if (!textArea.trim()) {
                    setFileError("");
                    setDraggingOver(true);
                  }
                }}
                onDragLeave={() => setDraggingOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  validateAndSelectFiles(e.dataTransfer.files);
                }}
                onChange={(e) => {
                  if (e.target.files) validateAndSelectFiles(e.target.files);
                }}
                opacity={0}
                position="absolute"
                inset={0}
                w="100%"
                h="100%"
                cursor="pointer"
              />
            </Flex>
            <FormErrorMessage>{fileError}</FormErrorMessage>
          </FormControl>

          <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={3}>
            <FormControl>
              <FormLabel fontSize="sm">Category</FormLabel>
              <Select
                placeholder="No category"
                value={addCategory}
                onChange={(e) => setAddCategory(e.target.value)}
              >
                {categoryList.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </FormControl>
            <FormControl>
              <FormLabel fontSize="sm">Tags (comma-separated)</FormLabel>
              <Input
                placeholder="linux, iso"
                value={addTags}
                onChange={(e) => setAddTags(e.target.value)}
              />
            </FormControl>
          </SimpleGrid>

          <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={3}>
            <FormControl>
              <FormLabel fontSize="sm">Save Path</FormLabel>
              <Input
                placeholder={settings?.save_path || "Server default"}
                value={addSavePath}
                onChange={(e) => setAddSavePath(e.target.value)}
              />
            </FormControl>
            <FormControl>
              <FormLabel fontSize="sm">Content Layout</FormLabel>
              <Select
                value={addContentLayout}
                onChange={(e) => setAddContentLayout(e.target.value as TorrSettingContentLayout)}
              >
                <option value="Original">Original</option>
                <option value="Subfolder">Create subfolder</option>
                <option value="NoSubfolder">No subfolder</option>
              </Select>
            </FormControl>
          </SimpleGrid>

          <SimpleGrid columns={2} spacing={3}>
            <FormControl>
              <FormLabel fontSize="sm">DL Limit (KiB/s)</FormLabel>
              <Input
                type="number"
                min={0}
                placeholder="Unlimited"
                value={addDlLimitKiB}
                onChange={(e) => setAddDlLimitKiB(e.target.value)}
              />
            </FormControl>
            <FormControl>
              <FormLabel fontSize="sm">UL Limit (KiB/s)</FormLabel>
              <Input
                type="number"
                min={0}
                placeholder="Unlimited"
                value={addUpLimitKiB}
                onChange={(e) => setAddUpLimitKiB(e.target.value)}
              />
            </FormControl>
          </SimpleGrid>

          <Divider borderColor={borderColor} />

          <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={3}>
            <FormControl display="flex" alignItems="center" justifyContent="space-between">
              <FormLabel fontSize="sm" mb={0}>Auto Management (TMM)</FormLabel>
              <Switch isChecked={addAutoTmm} onChange={(e) => setAddAutoTmm(e.target.checked)} />
            </FormControl>
            <FormControl display="flex" alignItems="center" justifyContent="space-between">
              <FormLabel fontSize="sm" mb={0}>Add Paused</FormLabel>
              <Switch isChecked={addStartPaused} onChange={(e) => setAddStartPaused(e.target.checked)} />
            </FormControl>
            <FormControl display="flex" alignItems="center" justifyContent="space-between">
              <FormLabel fontSize="sm" mb={0}>Sequential Download</FormLabel>
              <Switch isChecked={addSequential} onChange={(e) => setAddSequential(e.target.checked)} />
            </FormControl>
            <FormControl display="flex" alignItems="center" justifyContent="space-between">
              <FormLabel fontSize="sm" mb={0}>First & Last Piece First</FormLabel>
              <Switch isChecked={addFirstLast} onChange={(e) => setAddFirstLast(e.target.checked)} />
            </FormControl>
            <FormControl display="flex" alignItems="center" justifyContent="space-between">
              <FormLabel fontSize="sm" mb={0}>Skip Hash Checking</FormLabel>
              <Switch isChecked={addSkipCheck} onChange={(e) => setAddSkipCheck(e.target.checked)} />
            </FormControl>
          </SimpleGrid>

          <Button
            colorScheme="blue"
            size="lg"
            w="100%"
            mt={2}
            isLoading={attemptAddLoading}
            isDisabled={!textArea.trim() && files.length === 0}
            onClick={() => attemptAddTorrent()}
          >
            Add Torrent
          </Button>
        </VStack>
      </IosBottomSheet>

      {/* Rename Modal */}
      <IosBottomSheet title="Rename Torrent" disclosure={renameDisclosure}>
        <VStack spacing={4} align="stretch">
          <FormControl>
            <FormLabel fontSize="sm">New Name</FormLabel>
            <Input value={renameValue} onChange={(e) => setRenameValue(e.target.value)} />
          </FormControl>
          <Button
            colorScheme="blue"
            isDisabled={!activeTorrent || !renameValue.trim() || renameValue === activeTorrent.name}
            onClick={() => {
              if (!activeTorrent) return;
              TorrClient.renameTorrent(activeTorrent.hash, renameValue.trim())
                .then(() => {
                  toast({ title: "Torrent renamed", status: "success", duration: 1800 });
                  renameDisclosure.onClose();
                  setTimeout(refetchSync, 150);
                })
                .catch((err: any) => toast({ title: "Rename failed", description: err?.message, status: "error" }));
            }}
          >
            Save Name
          </Button>
        </VStack>
      </IosBottomSheet>

      {/* Move Location Modal (single & bulk) */}
      <IosBottomSheet
        title={
          moveTargetHashes.length > 1
            ? `Move ${moveTargetHashes.length} Torrents`
            : "Move Location"
        }
        disclosure={moveDisclosure}
      >
        <VStack spacing={4} align="stretch">
          <FormControl>
            <FormLabel fontSize="sm">Destination Path on Host</FormLabel>
            <Input
              placeholder="/path/to/save"
              value={moveValue}
              onChange={(e) => setMoveValue(e.target.value)}
            />
          </FormControl>
          <Button
            colorScheme="blue"
            isDisabled={moveTargetHashes.length === 0 || !moveValue.trim()}
            onClick={() => {
              if (moveTargetHashes.length === 0) return;
              TorrClient.setLocation(moveTargetHashes.join("|"), moveValue.trim())
                .then(() => {
                  toast({
                    title:
                      moveTargetHashes.length > 1
                        ? `Moved ${moveTargetHashes.length} torrents`
                        : "Location updated",
                    status: "success",
                    duration: 1800,
                  });
                  moveDisclosure.onClose();
                  setTimeout(refetchSync, 150);
                })
                .catch((err: any) => toast({ title: "Move failed", description: err?.message, status: "error" }));
            }}
          >
            {moveTargetHashes.length > 1
              ? `Move ${moveTargetHashes.length} Torrents`
              : "Move Torrent"}
          </Button>
        </VStack>
      </IosBottomSheet>

      {/* Set Speed & Share Limits Modal (single & bulk) */}
      <IosBottomSheet
        title="Speed & Share Limits"
        disclosure={limitsDisclosure}
      >
        <VStack spacing={4} align="stretch">
          {limitsTarget && (
            <Text fontSize="xs" color={mutedColor} noOfLines={2}>
              {limitsTarget.title}
            </Text>
          )}
          <SimpleGrid columns={2} spacing={3}>
            <FormControl>
              <FormLabel fontSize="xs">DL Limit (KiB/s, 0 = none)</FormLabel>
              <Input
                type="number"
                min={0}
                value={limitDlKiB}
                onChange={(e) => setLimitDlKiB(e.target.value)}
              />
            </FormControl>
            <FormControl>
              <FormLabel fontSize="xs">UL Limit (KiB/s, 0 = none)</FormLabel>
              <Input
                type="number"
                min={0}
                value={limitUlKiB}
                onChange={(e) => setLimitUlKiB(e.target.value)}
              />
            </FormControl>
            <FormControl>
              <FormLabel fontSize="xs">Ratio (-2 global, -1 none)</FormLabel>
              <Input
                type="number"
                step="0.1"
                value={limitRatio}
                onChange={(e) => setLimitRatio(e.target.value)}
              />
            </FormControl>
            <FormControl>
              <FormLabel fontSize="xs">Seed Min (-2 global, -1 none)</FormLabel>
              <Input
                type="number"
                value={limitSeedMin}
                onChange={(e) => setLimitSeedMin(e.target.value)}
              />
            </FormControl>
          </SimpleGrid>
          <Button
            colorScheme="blue"
            isLoading={isSavingLimits}
            isDisabled={!limitsTarget || limitsTarget.hashes.length === 0}
            onClick={() => {
              if (!limitsTarget || limitsTarget.hashes.length === 0) return;
              const joined = limitsTarget.hashes.join("|");
              setIsSavingLimits(true);
              Promise.all([
                TorrClient.setDownloadLimit(
                  joined,
                  Math.max(0, Number(limitDlKiB) || 0) * 1024
                ),
                TorrClient.setUploadLimit(
                  joined,
                  Math.max(0, Number(limitUlKiB) || 0) * 1024
                ),
                TorrClient.setShareLimits(
                  joined,
                  Number(limitRatio),
                  Number(limitSeedMin)
                ),
              ])
                .then(() => {
                  toast({
                    title: "Limits updated",
                    status: "success",
                    duration: 1800,
                  });
                  limitsDisclosure.onClose();
                  setTimeout(refetchSync, 200);
                })
                .catch((err: any) =>
                  toast({
                    title: "Failed to save limits",
                    description: err?.message,
                    status: "error",
                  })
                )
                .finally(() => setIsSavingLimits(false));
            }}
          >
            Save Limits
          </Button>
        </VStack>
      </IosBottomSheet>

      {/* Global Speed Limits Modal */}
      <IosBottomSheet
        title="Global Speed Limits"
        disclosure={globalLimitsDisclosure}
      >
        <VStack spacing={4} align="stretch">
          <Text fontSize="xs" color={mutedColor}>
            Apply standard global transfer caps across all torrents (0 = unlimited).
          </Text>
          <SimpleGrid columns={2} spacing={3}>
            <FormControl>
              <FormLabel fontSize="xs">Download Cap (KiB/s)</FormLabel>
              <Input
                type="number"
                min={0}
                value={globalDlKiB}
                onChange={(e) => setGlobalDlKiB(e.target.value)}
              />
            </FormControl>
            <FormControl>
              <FormLabel fontSize="xs">Upload Cap (KiB/s)</FormLabel>
              <Input
                type="number"
                min={0}
                value={globalUlKiB}
                onChange={(e) => setGlobalUlKiB(e.target.value)}
              />
            </FormControl>
          </SimpleGrid>
          <Button
            colorScheme="blue"
            isLoading={isSavingGlobalLimits}
            onClick={() => {
              setIsSavingGlobalLimits(true);
              Promise.all([
                TorrClient.setGlobalDownloadLimit(
                  Math.max(0, Number(globalDlKiB) || 0) * 1024
                ),
                TorrClient.setGlobalUploadLimit(
                  Math.max(0, Number(globalUlKiB) || 0) * 1024
                ),
              ])
                .then(() => {
                  toast({
                    title: "Global speed limits updated",
                    status: "success",
                    duration: 1800,
                  });
                  globalLimitsDisclosure.onClose();
                  setTimeout(refetchSync, 200);
                })
                .catch((err: any) =>
                  toast({
                    title: "Update failed",
                    description: err?.message,
                    status: "error",
                  })
                )
                .finally(() => setIsSavingGlobalLimits(false));
            }}
          >
            Save Global Limits
          </Button>
        </VStack>
      </IosBottomSheet>

      {/* Change Category Modal */}
      <IosBottomSheet title="Change Category" disclosure={categoryDisclosure}>
        <VStack spacing={4} align="stretch">
          <FormControl>
            <FormLabel fontSize="sm">Category</FormLabel>
            <Select
              value={categoryValue}
              onChange={(e) => setCategoryValue(e.target.value)}
            >
              <option value="">No Category</option>
              {categoryList.map((c) => (
                <option key={c.name} value={c.name}>{c.name}</option>
              ))}
            </Select>
          </FormControl>
          <Button
            colorScheme="blue"
            onClick={() => {
              if (!activeTorrent) return;
              TorrClient.setTorrentCategory(activeTorrent.hash, categoryValue)
                .then(() => {
                  toast({ title: "Category updated", status: "success", duration: 1800 });
                  categoryDisclosure.onClose();
                  setTimeout(refetchSync, 150);
                })
                .catch((err: any) => toast({ title: "Update failed", description: err?.message, status: "error" }));
            }}
          >
            Save Category
          </Button>
        </VStack>
      </IosBottomSheet>

      {/* Manage Tags Modal */}
      <IosBottomSheet title="Manage Tags" disclosure={tagsDisclosure}>
        <VStack spacing={4} align="stretch">
          <Box>
            <Text fontSize="xs" fontWeight={600} color={mutedColor} mb={2}>
              Assigned Tags
            </Text>
            {liveModalTags.length === 0 ? (
              <Text fontSize="xs" color={mutedColor}>
                No tags assigned to this torrent.
              </Text>
            ) : (
              <Flex gap={1.5} flexWrap="wrap">
                {liveModalTags.map((tag) => (
                  <Tag key={tag} size="sm" colorScheme="blue" borderRadius="full">
                    <TagLabel>{tag}</TagLabel>
                    <TagCloseButton
                      aria-label={`Remove tag ${tag}`}
                      onClick={() => {
                        if (!liveModalTorrent) return;
                        TorrClient.removeTags(liveModalTorrent.hash, tag)
                          .then(() => {
                            toast({ title: `Removed tag ${tag}`, status: "success", duration: 1600 });
                            setTimeout(refetchSync, 150);
                          })
                          .catch((err: any) =>
                            toast({ title: "Tag update failed", description: err?.message, status: "error" })
                          );
                      }}
                    />
                  </Tag>
                ))}
              </Flex>
            )}
          </Box>

          {tags.filter((t) => liveModalTags.indexOf(t) === -1).length > 0 && (
            <Box>
              <Text fontSize="xs" fontWeight={600} color={mutedColor} mb={2}>
                Quick Add Existing Tag
              </Text>
              <Flex gap={1.5} flexWrap="wrap">
                {tags
                  .filter((t) => liveModalTags.indexOf(t) === -1)
                  .map((tag) => (
                    <Button
                      key={tag}
                      size="xs"
                      variant="outline"
                      borderRadius="full"
                      onClick={() => {
                        if (!liveModalTorrent) return;
                        TorrClient.addTags(liveModalTorrent.hash, tag)
                          .then(() => {
                            toast({ title: `Added tag ${tag}`, status: "success", duration: 1600 });
                            setTimeout(refetchSync, 150);
                          })
                          .catch((err: any) =>
                            toast({ title: "Tag update failed", description: err?.message, status: "error" })
                          );
                      }}
                    >
                      + {tag}
                    </Button>
                  ))}
              </Flex>
            </Box>
          )}

          <FormControl>
            <FormLabel fontSize="sm">Add Custom Tag (comma-separated)</FormLabel>
            <Flex gap={2}>
              <Input
                list="iqbit-row-tags"
                placeholder="movies, 4k"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
              />
              <datalist id="iqbit-row-tags">
                {tags.map((t) => (
                  <option key={t} value={t} />
                ))}
              </datalist>
              <Button
                colorScheme="blue"
                isDisabled={!liveModalTorrent || !tagInput.trim()}
                onClick={() => {
                  if (!liveModalTorrent) return;
                  TorrClient.addTags(liveModalTorrent.hash, tagInput.trim())
                    .then(() => {
                      toast({ title: "Tags added", status: "success", duration: 1800 });
                      setTagInput("");
                      setTimeout(refetchSync, 150);
                    })
                    .catch((err: any) => toast({ title: "Tag update failed", description: err?.message, status: "error" }));
                }}
              >
                Add
              </Button>
            </Flex>
          </FormControl>
        </VStack>
      </IosBottomSheet>

      {/* Bulk Category Modal */}
      <IosBottomSheet title="Set Category for Selected" disclosure={bulkCategoryDisclosure}>
        <VStack spacing={4} align="stretch">
          <Select value={bulkCategoryVal} onChange={(e) => setBulkCategoryVal(e.target.value)}>
            <option value="">No Category</option>
            {categoryList.map((c) => (
              <option key={c.name} value={c.name}>{c.name}</option>
            ))}
          </Select>
          <Button
            colorScheme="blue"
            onClick={() => {
              bulkAction("Category updated", (h) => TorrClient.setTorrentCategory(h, bulkCategoryVal));
              bulkCategoryDisclosure.onClose();
            }}
          >
            Apply to {selectedHashes.length} torrents
          </Button>
        </VStack>
      </IosBottomSheet>

      {/* Bulk Tag Modal */}
      <IosBottomSheet title="Add Tag to Selected" disclosure={bulkTagDisclosure}>
        <VStack spacing={4} align="stretch">
          <Input
            placeholder="tag1, tag2"
            value={bulkTagVal}
            onChange={(e) => setBulkTagVal(e.target.value)}
          />
          <Button
            colorScheme="blue"
            isDisabled={!bulkTagVal.trim()}
            onClick={() => {
              bulkAction("Tags added", (h) => TorrClient.addTags(h, bulkTagVal.trim()));
              bulkTagDisclosure.onClose();
            }}
          >
            Add to {selectedHashes.length} torrents
          </Button>
        </VStack>
      </IosBottomSheet>

      {/* Delete Confirmation Modal */}
      <IosBottomSheet
        title={deleteTarget?.deleteFiles ? "Delete Torrent & Files" : "Remove Torrent"}
        disclosure={deleteDisclosure}
      >
        <VStack spacing={4} align="stretch">
          <Text fontSize="sm">
            {deleteTarget?.deleteFiles
              ? `Permanently delete downloaded files from disk for "${deleteTarget?.title}"?`
              : `Remove "${deleteTarget?.title}" from qBittorrent? Files on disk will be kept.`}
          </Text>
          <Checkbox
            isChecked={Boolean(deleteTarget?.deleteFiles)}
            onChange={(e) =>
              setDeleteTarget((curr) =>
                curr ? { ...curr, deleteFiles: e.target.checked } : curr
              )
            }
          >
            Also delete files from disk
          </Checkbox>
          <Flex gap={3} justifyContent="flex-end">
            <Button variant="ghost" onClick={deleteDisclosure.onClose}>
              Cancel
            </Button>
            <Button colorScheme="red" isLoading={isDeleting} onClick={confirmDelete}>
              {deleteTarget?.deleteFiles ? "Delete Files" : "Remove"}
            </Button>
          </Flex>
        </VStack>
      </IosBottomSheet>
    </Box>
  );
};

export default Home;
