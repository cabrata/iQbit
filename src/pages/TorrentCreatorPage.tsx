import React, { useMemo, useRef, useState } from "react";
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
  FormHelperText,
  FormLabel,
  Heading,
  IconButton,
  Input,
  Progress,
  Select,
  SimpleGrid,
  Spinner,
  Switch,
  Text,
  Textarea,
  useColorModeValue,
  useToast,
  VStack,
} from "@chakra-ui/react";
import {
  IoCopyOutline,
  IoDocumentOutline,
  IoDownloadOutline,
  IoFolderOpenOutline,
  IoMagnetOutline,
  IoSendOutline,
  IoTrashOutline,
} from "react-icons/io5";
import { useMutation, useQuery } from "react-query";
import PageHeader from "../components/PageHeader";
import SegmentedPicker from "../components/SegmentedPicker";
import { TorrClient } from "../utils/TorrClient";
import { TorrCreatorFormat } from "../types";
import {
  createLocalTorrent,
  LocalTorrentResult,
} from "../utils/localTorrentCreator";
import { formatBytes } from "../utils/createETAString";
import { copyToClipboard } from "../utils/clipboard";

const PIECE_SIZES = [
  { label: "Auto", value: 0 },
  { label: "16 KiB", value: 16 * 1024 },
  { label: "32 KiB", value: 32 * 1024 },
  { label: "64 KiB", value: 64 * 1024 },
  { label: "128 KiB", value: 128 * 1024 },
  { label: "256 KiB", value: 256 * 1024 },
  { label: "512 KiB", value: 512 * 1024 },
  { label: "1 MiB", value: 1024 * 1024 },
  { label: "2 MiB", value: 2 * 1024 * 1024 },
  { label: "4 MiB", value: 4 * 1024 * 1024 },
  { label: "8 MiB", value: 8 * 1024 * 1024 },
  { label: "16 MiB", value: 16 * 1024 * 1024 },
];

const PUBLIC_TRACKERS = [
  "udp://tracker.opentrackr.org:1337/announce",
  "udp://open.stealth.si:80/announce",
  "udp://tracker.torrent.eu.org:451/announce",
  "udp://exodus.desync.com:6969/announce",
  "https://tracker.tamersunion.org:443/announce",
];

function appendPublicTrackers(current: string): string {
  const existingLines = current
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const next = existingLines.slice();
  for (let i = 0; i < PUBLIC_TRACKERS.length; i++) {
    const tracker = PUBLIC_TRACKERS[i];
    if (next.indexOf(tracker) === -1) {
      next.push(tracker);
    }
  }
  return next.join("\n");
}

export interface TorrentCreatorPageProps {
  embedded?: boolean;
}

const TorrentCreatorPage: React.FC<TorrentCreatorPageProps> = ({ embedded = false }) => {
  const [mode, setMode] = useState(0); // 0 = Server Path (qBit v5), 1 = Local Files (Browser)
  const toast = useToast();

  const surfaceBg = useColorModeValue("#FFFFFF", "#1C1C1E");
  const mutedBg = useColorModeValue("#F2F2F7", "#2C2C2E");
  const borderColor = useColorModeValue(
    "rgba(60, 60, 67, 0.14)",
    "rgba(255, 255, 255, 0.12)"
  );
  const mutedColor = useColorModeValue("#5B616E", "#A1A7B3");

  // --- Server Path Mode State ---
  const [sourcePath, setSourcePath] = useState("");
  const [torrentFilePath, setTorrentFilePath] = useState("");
  const [format, setFormat] = useState<TorrCreatorFormat>("hybrid");
  const [pieceSize, setPieceSize] = useState(0);
  const [isPrivate, setIsPrivate] = useState(false);
  const [startSeeding, setStartSeeding] = useState(true);
  const [optimizeAlignment, setOptimizeAlignment] = useState(true);
  const [trackers, setTrackers] = useState("");
  const [urlSeeds, setUrlSeeds] = useState("");
  const [comment, setComment] = useState("");
  const [sourceTag, setSourceTag] = useState("");

  const { data: settings } = useQuery("creatorSettings", TorrClient.getSettings, {
    staleTime: 30000,
  });

  const {
    data: tasks,
    isLoading: tasksLoading,
    isError: tasksError,
    error: tasksErrorObj,
    refetch: refetchTasks,
  } = useQuery("creatorTasks", () => TorrClient.getTorrentCreatorStatus(), {
    enabled: mode === 0,
    refetchInterval: 2000,
    retry: false,
  });

  const isUnsupportedV4 = (tasksErrorObj as any)?.response?.status === 404;

  const { mutate: addTask, isLoading: addingTask } = useMutation(
    "addCreatorTask",
    () =>
      TorrClient.addTorrentCreatorTask({
        sourcePath: sourcePath.trim(),
        torrentFilePath: torrentFilePath.trim() || undefined,
        format,
        pieceSize,
        private: isPrivate,
        startSeeding,
        optimizeAlignment,
        trackers: trackers.trim() || undefined,
        urlSeeds: urlSeeds.trim() || undefined,
        comment: comment.trim() || undefined,
        source: sourceTag.trim() || undefined,
      }),
    {
      onSuccess: () => {
        toast({
          title: "Torrent creation task queued",
          status: "success",
          duration: 2200,
        });
        refetchTasks();
      },
      onError: (err: any) => {
        toast({
          title: "Failed to queue task",
          description:
            err?.response?.status === 404
              ? "Your qBittorrent server does not support the Torrent Creator API (requires v5.0+). Switch to Local Browser mode."
              : err?.message || "Verify source path exists on the server.",
          status: "error",
          duration: 3500,
        });
      },
    }
  );

  const downloadTaskFile = async (taskID: string, srcPath: string) => {
    try {
      const blob = await TorrClient.downloadCreatedTorrent(taskID);
      const base = srcPath.split(/[\\/]/).filter(Boolean).pop() || taskID;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = base.endsWith(".torrent") ? base : `${base}.torrent`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err: any) {
      toast({
        title: "Could not download .torrent",
        description: err?.message || "Task may still be running.",
        status: "error",
      });
    }
  };

  const deleteTask = (taskID: string) => {
    TorrClient.deleteTorrentCreatorTask(taskID)
      .then(() => {
        toast({ title: "Task removed", status: "success", duration: 1800 });
        refetchTasks();
      })
      .catch((err: any) =>
        toast({ title: "Delete failed", description: err?.message, status: "error" })
      );
  };

  // --- Local Browser Mode State ---
  const [localFiles, setLocalFiles] = useState<File[]>([]);
  const [localName, setLocalName] = useState("");
  const [localPieceSize, setLocalPieceSize] = useState(0);
  const [localTrackers, setLocalTrackers] = useState("");
  const [localUrlSeeds, setLocalUrlSeeds] = useState("");
  const [localComment, setLocalComment] = useState("");
  const [localSource, setLocalSource] = useState("");
  const [localPrivate, setLocalPrivate] = useState(false);
  const [localProgress, setLocalProgress] = useState<number | null>(null);
  const [localResult, setLocalResult] = useState<LocalTorrentResult | null>(null);
  const [localError, setLocalError] = useState("");
  const [seedSavePath, setSeedSavePath] = useState("");
  const [seedSkipCheck, setSeedSkipCheck] = useState(false);
  const [isSendingToQbit, setIsSendingToQbit] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);

  const localTotalSize = useMemo(
    () => localFiles.reduce((sum, f) => sum + f.size, 0),
    [localFiles]
  );

  const handleSelectLocalFiles = (list: FileList | null) => {
    if (!list || list.length === 0) return;
    const arr: File[] = [];
    for (let i = 0; i < list.length; i++) arr.push(list[i]);
    setLocalFiles(arr);
    setLocalResult(null);
    setLocalError("");
  };

  const handleBuildLocal = async () => {
    if (localFiles.length === 0) return;
    setLocalError("");
    setLocalResult(null);
    setLocalProgress(0);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await createLocalTorrent({
        files: localFiles,
        name: localName.trim() || undefined,
        pieceLength: localPieceSize,
        trackers: localTrackers.split(/\r?\n/),
        urlSeeds: localUrlSeeds.split(/\r?\n/),
        comment: localComment,
        source: localSource,
        isPrivate: localPrivate,
        signal: controller.signal,
        onProgress: (p) => setLocalProgress(p),
      });
      setLocalResult(res);
      setLocalProgress(null);
      toast({ title: "Torrent file created", status: "success", duration: 2200 });
    } catch (err: any) {
      setLocalProgress(null);
      setLocalError(err?.message || "Failed to build .torrent file.");
    } finally {
      abortRef.current = null;
    }
  };

  const downloadLocalResult = () => {
    if (!localResult) return;
    const url = URL.createObjectURL(localResult.blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = localResult.filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const sendLocalToQbit = async () => {
    if (!localResult) return;
    setIsSendingToQbit(true);
    try {
      const file = new File([localResult.blob], localResult.filename, {
        type: "application/x-bittorrent",
      });
      await TorrClient.addTorrent({
        files: [file],
        savepath: seedSavePath.trim() || undefined,
        autoTMM: seedSavePath.trim() ? false : undefined,
        skip_checking: seedSkipCheck,
        paused: false,
        stopped: false,
      });
      toast({
        title: "Sent to qBittorrent",
        description:
          "Torrent added. If the original files exist at the target host path, qBittorrent will verify them and start seeding.",
        status: "success",
        duration: 3200,
      });
    } catch (err: any) {
      toast({
        title: "Upload failed",
        description: err?.message || "Could not add torrent to server.",
        status: "error",
      });
    } finally {
      setIsSendingToQbit(false);
    }
  };

  const copyText = async (text: string, label: string) => {
    const ok = await copyToClipboard(text);
    if (ok) {
      toast({ title: `${label} copied`, status: "success", duration: 1800 });
    } else {
      toast({ title: `Failed to copy ${label}`, status: "error" });
    }
  };

  return (
    <Box>
      {!embedded && (
        <PageHeader
          title="Torrent Creator"
          subtitle="Create .torrent files on your qBittorrent host or directly in your browser"
        />
      )}

      <Box maxW="460px" mb={6}>
        <SegmentedPicker
          ariaLabel="Torrent creator mode"
          options={["Server Path (v5+)", "Local Browser"]}
          selected={mode}
          onSelect={setMode}
        />
      </Box>

      {mode === 0 && (
        <SimpleGrid key="creator-server" columns={{ base: 1, xl: 2 }} spacing={5} alignItems="start" className="iqbit-tab-enter">
          <Box
            bg={surfaceBg}
            border="1px solid"
            borderColor={borderColor}
            borderRadius="18px"
            p={5}
          >
            <Heading as="h2" size="sm" mb={4}>
              New Server Task
            </Heading>

            {isUnsupportedV4 && (
              <Alert status="warning" borderRadius="12px" mb={4}>
                <AlertIcon />
                <Box flex={1}>
                  <AlertTitle fontSize="sm">qBittorrent v5.0+ Required</AlertTitle>
                  <AlertDescription fontSize="xs">
                    This server returned 404 for the Torrent Creator API. Use Local Browser mode to hash and export .torrent files directly.
                  </AlertDescription>
                </Box>
                <Button size="xs" onClick={() => setMode(1)}>
                  Switch
                </Button>
              </Alert>
            )}

            <VStack spacing={4} align="stretch">
              <FormControl isRequired>
                <FormLabel fontSize="sm">Source File or Folder Path on Host</FormLabel>
                <Input
                  placeholder={
                    settings?.save_path
                      ? `${settings.save_path}/my-release`
                      : "/downloads/my-release"
                  }
                  value={sourcePath}
                  onChange={(e) => setSourcePath(e.target.value)}
                />
                <FormHelperText fontSize="xs">
                  Absolute path accessible to the qBittorrent daemon.
                </FormHelperText>
              </FormControl>

              <FormControl>
                <FormLabel fontSize="sm">Save .torrent Output Path (Optional)</FormLabel>
                <Input
                  placeholder="/torrents/my-release.torrent"
                  value={torrentFilePath}
                  onChange={(e) => setTorrentFilePath(e.target.value)}
                />
              </FormControl>

              <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={3}>
                <FormControl>
                  <FormLabel fontSize="sm">Format</FormLabel>
                  <Select
                    value={format}
                    onChange={(e) => setFormat(e.target.value as TorrCreatorFormat)}
                  >
                    <option value="hybrid">Hybrid (v1 + v2)</option>
                    <option value="v1">v1 only</option>
                    <option value="v2">v2 only</option>
                  </Select>
                </FormControl>
                <FormControl>
                  <FormLabel fontSize="sm">Piece Size</FormLabel>
                  <Select
                    value={pieceSize}
                    onChange={(e) => setPieceSize(Number(e.target.value))}
                  >
                    {PIECE_SIZES.map((p) => (
                      <option key={p.value} value={p.value}>
                        {p.label}
                      </option>
                    ))}
                  </Select>
                </FormControl>
              </SimpleGrid>

              <FormControl>
                <Flex justifyContent="space-between" alignItems="center" mb={1.5} gap={2} flexWrap="wrap">
                  <FormLabel fontSize="sm" mb={0}>Trackers (one URL per line)</FormLabel>
                  <Button
                    size="xs"
                    variant="ghost"
                    colorScheme="blue"
                    onClick={() => setTrackers((curr) => appendPublicTrackers(curr))}
                  >
                    Insert Public Trackers
                  </Button>
                </Flex>
                <Textarea
                  rows={3}
                  placeholder="https://tracker.example.com/announce"
                  value={trackers}
                  onChange={(e) => setTrackers(e.target.value)}
                />
                {isPrivate && !trackers.trim() && (
                  <FormHelperText fontSize="xs" color="orange.500">
                    Private torrents disable DHT/PEX. Add at least one tracker URL so peers can find the seeder.
                  </FormHelperText>
                )}
              </FormControl>

              <FormControl>
                <FormLabel fontSize="sm">Web Seeds (one URL per line)</FormLabel>
                <Textarea
                  rows={2}
                  placeholder="https://mirror.example.com/files/"
                  value={urlSeeds}
                  onChange={(e) => setUrlSeeds(e.target.value)}
                />
              </FormControl>

              <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={3}>
                <FormControl>
                  <FormLabel fontSize="sm">Comment</FormLabel>
                  <Input
                    placeholder="Optional note"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                  />
                </FormControl>
                <FormControl>
                  <FormLabel fontSize="sm">Source Tag</FormLabel>
                  <Input
                    placeholder="Optional tracker source"
                    value={sourceTag}
                    onChange={(e) => setSourceTag(e.target.value)}
                  />
                </FormControl>
              </SimpleGrid>

              <SimpleGrid columns={{ base: 1, sm: 3 }} spacing={3}>
                <FormControl display="flex" alignItems="center" justifyContent="space-between">
                  <FormLabel fontSize="sm" mb={0}>Private</FormLabel>
                  <Switch isChecked={isPrivate} onChange={(e) => setIsPrivate(e.target.checked)} />
                </FormControl>
                <FormControl display="flex" alignItems="center" justifyContent="space-between">
                  <FormLabel fontSize="sm" mb={0}>Start Seeding</FormLabel>
                  <Switch isChecked={startSeeding} onChange={(e) => setStartSeeding(e.target.checked)} />
                </FormControl>
                <FormControl display="flex" alignItems="center" justifyContent="space-between">
                  <FormLabel fontSize="sm" mb={0}>Align Files</FormLabel>
                  <Switch
                    isChecked={optimizeAlignment}
                    onChange={(e) => setOptimizeAlignment(e.target.checked)}
                  />
                </FormControl>
              </SimpleGrid>

              <Button
                colorScheme="blue"
                size="lg"
                isLoading={addingTask}
                isDisabled={!sourcePath.trim() || isUnsupportedV4}
                onClick={() => addTask()}
              >
                Create Torrent Task
              </Button>
            </VStack>
          </Box>

          {/* Task Queue */}
          <Box
            bg={surfaceBg}
            border="1px solid"
            borderColor={borderColor}
            borderRadius="18px"
            p={5}
          >
            <Flex justifyContent="space-between" alignItems="center" mb={4}>
              <Heading as="h2" size="sm">
                Creator Task Queue
              </Heading>
              <Button size="xs" variant="ghost" onClick={() => refetchTasks()}>
                Refresh
              </Button>
            </Flex>

            {tasksLoading && (
              <Flex py={8} justifyContent="center" gap={2}>
                <Spinner size="sm" color="blue.500" />
                <Text fontSize="sm" color={mutedColor}>Loading tasks...</Text>
              </Flex>
            )}

            {tasksError && !isUnsupportedV4 && (
              <Alert status="error" borderRadius="12px">
                <AlertIcon />
                <Text fontSize="sm" flex={1}>
                  Failed to load creator queue.
                </Text>
                <Button size="xs" onClick={() => refetchTasks()}>
                  Retry
                </Button>
              </Alert>
            )}

            {!tasksLoading && (!tasksError || isUnsupportedV4) && (tasks || []).length === 0 && (
              <Box bg={mutedBg} borderRadius="12px" p={6} textAlign="center">
                <Text fontSize="sm" fontWeight={500}>
                  No torrent creation tasks yet.
                </Text>
                <Text fontSize="xs" color={mutedColor} mt={1}>
                  Submit a source path on the left to queue hashing on the server.
                </Text>
              </Box>
            )}

            <VStack spacing={3} align="stretch">
              {(tasks || []).map((task) => {
                const done = task.status === "Finished";
                const failed = task.status === "Failed";
                return (
                  <Box key={task.taskID} bg={mutedBg} borderRadius="12px" p={3.5}>
                    <Flex justifyContent="space-between" alignItems="flex-start" gap={2} mb={1.5}>
                      <Box minW={0} flex={1}>
                        <Text fontSize="sm" fontWeight={600} wordBreak="break-all">
                          {task.sourcePath}
                        </Text>
                        <Flex gap={2} mt={1} flexWrap="wrap" alignItems="center">
                          <Badge
                            colorScheme={done ? "green" : failed ? "red" : "blue"}
                            fontSize="10px"
                            borderRadius="5px"
                          >
                            {task.status}
                          </Badge>
                          {task.format && (
                            <Text fontSize="xs" color={mutedColor}>
                              {task.format.toUpperCase()}
                            </Text>
                          )}
                          {task.private && (
                            <Text fontSize="xs" color={mutedColor}>
                              Private
                            </Text>
                          )}
                        </Flex>
                      </Box>
                      <Flex gap={1} flexShrink={0}>
                        {done && (
                          <Button
                            size="xs"
                            colorScheme="blue"
                            leftIcon={<IoDownloadOutline size={14} />}
                            onClick={() => downloadTaskFile(task.taskID, task.sourcePath)}
                          >
                            .torrent
                          </Button>
                        )}
                        <IconButton
                          aria-label={`Delete task ${task.taskID}`}
                          icon={<IoTrashOutline size={15} />}
                          size="xs"
                          variant="ghost"
                          colorScheme="red"
                          onClick={() => deleteTask(task.taskID)}
                        />
                      </Flex>
                    </Flex>
                    {!done && !failed && (
                      <Progress
                        value={task.progress ?? 0}
                        size="xs"
                        borderRadius="full"
                        colorScheme="blue"
                        isIndeterminate={task.progress === undefined}
                      />
                    )}
                    {task.errorMessage && (
                      <Text fontSize="xs" color="red.500" mt={1.5}>
                        {task.errorMessage}
                      </Text>
                    )}
                  </Box>
                );
              })}
            </VStack>
          </Box>
        </SimpleGrid>
      )}

      {mode === 1 && (
        <SimpleGrid key="creator-local" columns={{ base: 1, xl: 2 }} spacing={5} alignItems="start" className="iqbit-tab-enter">
          <Box
            bg={surfaceBg}
            border="1px solid"
            borderColor={borderColor}
            borderRadius="18px"
            p={5}
          >
            <Heading as="h2" size="sm" mb={1}>
              Build .torrent in Browser (v1)
            </Heading>
            <Text fontSize="xs" color={mutedColor} mb={4}>
              Works with any qBittorrent version (HTTPS and plain HTTP). Files are hashed locally in your browser and never uploaded until you choose to send the .torrent file.
            </Text>

            <VStack spacing={4} align="stretch">
              <Flex gap={3} flexWrap="wrap">
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  hidden
                  onChange={(e) => handleSelectLocalFiles(e.target.files)}
                />
                <input
                  ref={folderInputRef}
                  type="file"
                  multiple
                  hidden
                  {...({ webkitdirectory: "", directory: "" } as any)}
                  onChange={(e) => handleSelectLocalFiles(e.target.files)}
                />
                <Button
                  leftIcon={<IoDocumentOutline />}
                  onClick={() => fileInputRef.current?.click()}
                >
                  Select Files
                </Button>
                <Button
                  leftIcon={<IoFolderOpenOutline />}
                  variant="outline"
                  onClick={() => folderInputRef.current?.click()}
                >
                  Select Folder
                </Button>
                {localFiles.length > 0 && (
                  <Button
                    variant="ghost"
                    colorScheme="red"
                    onClick={() => {
                      setLocalFiles([]);
                      setLocalResult(null);
                    }}
                  >
                    Clear
                  </Button>
                )}
              </Flex>

              {localFiles.length > 0 && (
                <Box bg={mutedBg} borderRadius="12px" p={3} maxH="160px" overflowY="auto">
                  <Text fontSize="xs" fontWeight={600} mb={1.5} className="tabular-nums">
                    {localFiles.length} {localFiles.length === 1 ? "file" : "files"} ({formatBytes(localTotalSize)})
                  </Text>
                  {localFiles.slice(0, 30).map((f, idx) => (
                    <Text key={idx} fontSize="xs" color={mutedColor} noOfLines={1}>
                      {(f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name} ({formatBytes(f.size)})
                    </Text>
                  ))}
                  {localFiles.length > 30 && (
                    <Text fontSize="xs" color={mutedColor} mt={1}>
                      And {localFiles.length - 30} more files
                    </Text>
                  )}
                </Box>
              )}

              <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={3}>
                <FormControl>
                  <FormLabel fontSize="sm">Torrent Name (Optional)</FormLabel>
                  <Input
                    placeholder="Auto from file/folder name"
                    value={localName}
                    onChange={(e) => setLocalName(e.target.value)}
                  />
                  {localFiles.length === 1 && (
                    <FormHelperText fontSize="xs">
                      Leave blank to keep the original filename so BitTorrent clients can match and seed it.
                    </FormHelperText>
                  )}
                </FormControl>
                <FormControl>
                  <FormLabel fontSize="sm">Piece Size</FormLabel>
                  <Select
                    value={localPieceSize}
                    onChange={(e) => setLocalPieceSize(Number(e.target.value))}
                  >
                    {PIECE_SIZES.map((p) => (
                      <option key={p.value} value={p.value}>
                        {p.label}
                      </option>
                    ))}
                  </Select>
                </FormControl>
              </SimpleGrid>

              <FormControl>
                <Flex justifyContent="space-between" alignItems="center" mb={1.5} gap={2} flexWrap="wrap">
                  <FormLabel fontSize="sm" mb={0}>Trackers (one URL per line)</FormLabel>
                  <Button
                    size="xs"
                    variant="ghost"
                    colorScheme="blue"
                    onClick={() => setLocalTrackers((curr) => appendPublicTrackers(curr))}
                  >
                    Insert Public Trackers
                  </Button>
                </Flex>
                <Textarea
                  rows={3}
                  placeholder="https://tracker.example.com/announce"
                  value={localTrackers}
                  onChange={(e) => setLocalTrackers(e.target.value)}
                />
                {localPrivate && !localTrackers.trim() && (
                  <FormHelperText fontSize="xs" color="orange.500">
                    Private torrents disable DHT/PEX. Add at least one tracker URL so peers can find the seeder.
                  </FormHelperText>
                )}
              </FormControl>

              <FormControl>
                <FormLabel fontSize="sm">Web Seeds (one URL per line)</FormLabel>
                <Textarea
                  rows={2}
                  placeholder="https://mirror.example.com/files/"
                  value={localUrlSeeds}
                  onChange={(e) => setLocalUrlSeeds(e.target.value)}
                />
              </FormControl>

              <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={3}>
                <FormControl>
                  <FormLabel fontSize="sm">Comment</FormLabel>
                  <Input
                    placeholder="Optional note"
                    value={localComment}
                    onChange={(e) => setLocalComment(e.target.value)}
                  />
                </FormControl>
                <FormControl>
                  <FormLabel fontSize="sm">Source Tag</FormLabel>
                  <Input
                    placeholder="Optional tracker source"
                    value={localSource}
                    onChange={(e) => setLocalSource(e.target.value)}
                  />
                </FormControl>
              </SimpleGrid>

              <FormControl display="flex" alignItems="center" justifyContent="space-between">
                <FormLabel fontSize="sm" mb={0}>Private torrent (disable DHT/PEX)</FormLabel>
                <Switch isChecked={localPrivate} onChange={(e) => setLocalPrivate(e.target.checked)} />
              </FormControl>

              {localError && (
                <Alert status="error" borderRadius="12px">
                  <AlertIcon />
                  <Text fontSize="sm">{localError}</Text>
                </Alert>
              )}

              {localProgress !== null ? (
                <Box>
                  <Flex justifyContent="space-between" fontSize="xs" mb={1} className="tabular-nums">
                    <Text fontWeight={600}>Hashing pieces...</Text>
                    <Text>{Math.round(localProgress * 100)}%</Text>
                  </Flex>
                  <Progress value={localProgress * 100} borderRadius="full" colorScheme="blue" mb={2} />
                  <Button
                    size="sm"
                    variant="outline"
                    colorScheme="red"
                    onClick={() => abortRef.current?.abort()}
                  >
                    Cancel Hashing
                  </Button>
                </Box>
              ) : (
                <Button
                  colorScheme="blue"
                  size="lg"
                  isDisabled={localFiles.length === 0}
                  onClick={handleBuildLocal}
                >
                  Generate .torrent File
                </Button>
              )}
            </VStack>
          </Box>

          <Box
            bg={surfaceBg}
            border="1px solid"
            borderColor={borderColor}
            borderRadius="18px"
            p={5}
          >
            <Heading as="h2" size="sm" mb={4}>
              Output
            </Heading>

            {!localResult ? (
              <Box bg={mutedBg} borderRadius="12px" p={6} textAlign="center">
                <Text fontSize="sm" fontWeight={500}>
                  Ready to build a .torrent file.
                </Text>
                <Text fontSize="xs" color={mutedColor} mt={1}>
                  Select one or more files (or a folder) and click Generate .torrent File.
                </Text>
              </Box>
            ) : (
              <VStack spacing={4} align="stretch">
                <Alert status="success" borderRadius="12px">
                  <AlertIcon />
                  <Box>
                    <AlertTitle fontSize="sm">{localResult.filename}</AlertTitle>
                    <AlertDescription fontSize="xs" className="tabular-nums">
                      {formatBytes(localResult.totalSize)} | {localResult.pieceCount} pieces ({formatBytes(localResult.pieceLength)} each)
                    </AlertDescription>
                  </Box>
                </Alert>

                <Box bg={mutedBg} borderRadius="12px" p={3} fontSize="xs" wordBreak="break-all">
                  <Text color={mutedColor} fontWeight={600} mb={1}>
                    Infohash (SHA-1)
                  </Text>
                  <Text fontFamily="monospace">{localResult.infoHash}</Text>
                </Box>

                <Alert status="info" borderRadius="12px" alignItems="flex-start">
                  <AlertIcon mt={0.5} />
                  <Box fontSize="xs">
                    <AlertTitle fontSize="sm" mb={1}>
                      Seeder Required to Download
                    </AlertTitle>
                    <AlertDescription display="flex" flexDirection="column" gap={1.5}>
                      <Text>
                        .torrent files and Magnet links only contain metadata and hashes, not the actual file data.
                      </Text>
                      <Text>
                        At least one client must hold the original file at 100% Seeding before other devices can download it (Magnet links stall on "Downloading metadata" when there are 0 seeders).
                      </Text>
                      <Text>
                        If the file is already on your qBittorrent host: use Server Path (v5+) with Start Seeding enabled, or enter its parent folder below and click Add &amp; Seed in qBittorrent.
                      </Text>
                      <Text>
                        If the file is only on this device: click Download .torrent, open it in a BitTorrent client on this device pointing to the original file folder so it seeds at 100%, and include trackers.
                      </Text>
                    </AlertDescription>
                  </Box>
                </Alert>

                <Box bg={mutedBg} borderRadius="12px" p={3.5}>
                  <Text fontSize="xs" fontWeight={600} mb={2.5}>
                    Seed on qBittorrent Host
                  </Text>
                  <VStack spacing={3} align="stretch">
                    <FormControl>
                      <FormLabel fontSize="xs" mb={1}>
                        Parent Folder Path on Host
                      </FormLabel>
                      <Input
                        size="sm"
                        bg={surfaceBg}
                        placeholder={settings?.save_path || "/downloads"}
                        value={seedSavePath}
                        onChange={(e) => setSeedSavePath(e.target.value)}
                      />
                      <FormHelperText fontSize="xs">
                        Folder on the qBittorrent host that already contains the original file or folder.
                      </FormHelperText>
                    </FormControl>
                    <FormControl display="flex" alignItems="center" justifyContent="space-between">
                      <FormLabel fontSize="xs" mb={0}>
                        Skip Hash Check
                      </FormLabel>
                      <Switch
                        size="sm"
                        isChecked={seedSkipCheck}
                        onChange={(e) => setSeedSkipCheck(e.target.checked)}
                      />
                    </FormControl>
                  </VStack>
                </Box>

                <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={2}>
                  <Button
                    colorScheme="blue"
                    leftIcon={<IoDownloadOutline />}
                    onClick={downloadLocalResult}
                  >
                    Download .torrent
                  </Button>
                  <Button
                    leftIcon={<IoSendOutline />}
                    variant="outline"
                    isLoading={isSendingToQbit}
                    onClick={sendLocalToQbit}
                  >
                    Add &amp; Seed in qBittorrent
                  </Button>
                  <Button
                    leftIcon={<IoMagnetOutline />}
                    variant="ghost"
                    onClick={() => copyText(localResult.magnetUri, "Magnet URI")}
                  >
                    Copy Magnet URI
                  </Button>
                  <Button
                    leftIcon={<IoCopyOutline />}
                    variant="ghost"
                    onClick={() => copyText(localResult.infoHash, "Infohash")}
                  >
                    Copy Infohash
                  </Button>
                </SimpleGrid>
              </VStack>
            )}
          </Box>
        </SimpleGrid>
      )}
    </Box>
  );
};

export default TorrentCreatorPage;
