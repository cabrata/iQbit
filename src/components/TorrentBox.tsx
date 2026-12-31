import React, { memo } from "react";
import {
  Badge,
  Box,
  Checkbox,
  Flex,
  Heading,
  IconButton,
  Progress,
  Skeleton,
  Tag,
  Text,
  useColorModeValue,
  useDisclosure,
} from "@chakra-ui/react";
import {
  IoArrowDown,
  IoArrowUp,
  IoEllipsisHorizontal,
  IoPause,
  IoPlay,
  IoPricetagsOutline,
  IoServerOutline,
} from "react-icons/io5";
import { useMutation } from "react-query";
import { TorrTorrentInfo } from "../types";
import stateDictionary, {
  getStateColorScheme,
  isTorrentPausedState,
} from "../utils/StateDictionary";
import { formatBytes, formatETA, formatSpeed } from "../utils/createETAString";
import { TorrClient } from "../utils/TorrClient";
import IosActionSheet from "./ios/IosActionSheet";

export interface TorrentItemActions {
  onInspect: (torrent: TorrTorrentInfo) => void;
  onRename: (torrent: TorrTorrentInfo) => void;
  onDelete: (torrent: TorrTorrentInfo, deleteFiles: boolean) => void;
  onChangeCategory: (torrent: TorrTorrentInfo) => void;
  onManageTags: (torrent: TorrTorrentInfo) => void;
  onMoveLocation: (torrent: TorrTorrentInfo) => void;
  onCopyMagnet: (torrent: TorrTorrentInfo) => void;
  onExport: (torrent: TorrTorrentInfo) => void;
  onSync: () => void;
}

export interface TorrentBoxProps extends TorrentItemActions {
  torrentData: TorrTorrentInfo;
  hash: string;
  isSelected?: boolean;
  bulkMode?: boolean;
  onToggleSelect?: (hash: string) => void;
  isActiveInspector?: boolean;
}

const TorrentBox = memo(
  ({
    torrentData,
    hash,
    isSelected = false,
    bulkMode = false,
    onToggleSelect,
    isActiveInspector = false,
    onInspect,
    onRename,
    onDelete,
    onChangeCategory,
    onManageTags,
    onMoveLocation,
    onCopyMagnet,
    onExport,
    onSync,
  }: TorrentBoxProps) => {
    const bg = useColorModeValue("#FFFFFF", "#1C1C1E");
    const borderColor = useColorModeValue(
      "rgba(60, 60, 67, 0.14)",
      "rgba(255, 255, 255, 0.12)"
    );
    const mutedColor = useColorModeValue("#5B616E", "#A1A7B3");
    const actionSheet = useDisclosure();

    const isDone = (torrentData.progress || 0) >= 1;
    const isPaused = isTorrentPausedState(torrentData.state);
    const stateMeta =
      stateDictionary[torrentData.state] || stateDictionary.unknown;
    const etaStr = formatETA(torrentData.eta);
    const tags = (torrentData.tags || "")
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const { mutate: togglePause, isLoading: pauseLoading } = useMutation(
      ["torrentTogglePause", hash],
      () => (isPaused ? TorrClient.resume(hash) : TorrClient.pause(hash)),
      { onSuccess: () => { setTimeout(onSync, 150); } }
    );

    const torrentWithHash: TorrTorrentInfo = { ...torrentData, hash };

    return (
      <Box
        bg={bg}
        border="1px solid"
        borderColor={isActiveInspector || isSelected ? "blue.500" : borderColor}
        borderRadius="16px"
        p={4}
        transition="border-color 150ms ease, background-color 150ms ease"
      >
        <Flex alignItems="flex-start" gap={3}>
          {(bulkMode || isSelected) && onToggleSelect && (
            <Checkbox
              pt={1}
              isChecked={isSelected}
              onChange={() => onToggleSelect(hash)}
              aria-label={`Select ${torrentData.name}`}
              size="lg"
            />
          )}

          <Box flex={1} minW={0}>
            <Flex
              alignItems="flex-start"
              justifyContent="space-between"
              gap={2}
              mb={1.5}
            >
              <Heading
                as="button"
                type="button"
                onClick={() => onInspect(torrentWithHash)}
                textAlign="left"
                fontSize="md"
                fontWeight={600}
                lineHeight="1.35"
                noOfLines={2}
                wordBreak="break-word"
                _hover={{ color: "blue.500" }}
                flex={1}
              >
                {torrentData.name}
              </Heading>
              <Badge
                colorScheme={getStateColorScheme(torrentData.state)}
                borderRadius="6px"
                px={2}
                py={0.5}
                fontSize="11px"
                flexShrink={0}
              >
                {stateMeta.short}
              </Badge>
            </Flex>

            <Flex
              alignItems="center"
              gap={3}
              flexWrap="wrap"
              fontSize="xs"
              color={mutedColor}
              mb={3}
            >
              <Flex alignItems="center" gap={1} className="tabular-nums">
                <IoServerOutline aria-hidden="true" size={13} />
                <span>{formatBytes(torrentData.total_size)}</span>
              </Flex>
              {torrentData.category && (
                <Flex alignItems="center" gap={1}>
                  <IoPricetagsOutline aria-hidden="true" size={13} />
                  <span>{torrentData.category}</span>
                </Flex>
              )}
              {tags.slice(0, 3).map((tag) => (
                <Tag
                  key={tag}
                  size="sm"
                  borderRadius="full"
                  variant="subtle"
                  fontSize="11px"
                >
                  {tag}
                </Tag>
              ))}
              {tags.length > 3 && (
                <Text as="span" fontSize="11px">
                  +{tags.length - 3}
                </Text>
              )}
            </Flex>

            <Flex
              justifyContent="space-between"
              alignItems="baseline"
              mb={1.5}
              className="tabular-nums"
            >
              <Flex alignItems="baseline" gap={2}>
                <Text fontSize="lg" fontWeight={700} color={isDone ? "green.500" : "blue.500"}>
                  {(100 * (torrentData.progress || 0)).toFixed(1)}%
                </Text>
                {!isDone && (
                  <Text fontSize="xs" color={mutedColor}>
                    {formatBytes(torrentData.downloaded)} downloaded
                  </Text>
                )}
              </Flex>
              <Text fontSize="xs" fontWeight={600} color={mutedColor}>
                {etaStr ? `ETA ${etaStr}` : `Ratio ${(torrentData.ratio || 0).toFixed(2)}`}
              </Text>
            </Flex>

            <Progress
              value={100 * (torrentData.progress || 0)}
              colorScheme={isDone ? "green" : "blue"}
              size="xs"
              borderRadius="full"
              mb={3}
            />

            <Flex
              justifyContent="space-between"
              alignItems="center"
              gap={2}
              flexWrap="wrap"
            >
              <Flex
                alignItems="center"
                gap={3}
                fontSize="xs"
                fontWeight={500}
                className="tabular-nums"
                color={mutedColor}
              >
                <Flex alignItems="center" gap={1}>
                  <IoArrowDown
                    aria-hidden="true"
                    size={13}
                    color={torrentData.dlspeed > 0 ? "#007AFF" : undefined}
                  />
                  <span>{formatSpeed(torrentData.dlspeed)}</span>
                </Flex>
                <Flex alignItems="center" gap={1}>
                  <IoArrowUp
                    aria-hidden="true"
                    size={13}
                    color={torrentData.upspeed > 0 ? "#1F8A42" : undefined}
                  />
                  <span>{formatSpeed(torrentData.upspeed)}</span>
                </Flex>
                <Text as="span">
                  S:{torrentData.num_seeds || 0} P:{torrentData.num_leechs || 0}
                </Text>
              </Flex>

              <Flex alignItems="center" gap={1}>
                <IosActionSheet
                  disclosure={actionSheet}
                  trigger={
                    <IconButton
                      aria-label={`Actions for ${torrentData.name}`}
                      icon={<IoEllipsisHorizontal size={18} />}
                      variant="ghost"
                      minW="40px"
                      minH="40px"
                      size="sm"
                      borderRadius="10px"
                      onClick={(e) => {
                        e.stopPropagation();
                        actionSheet.onToggle();
                      }}
                    />
                  }
                  options={[
                    {
                      label: "Inspect Details",
                      onClick: () => onInspect(torrentWithHash),
                    },
                    {
                      label: torrentData.force_start ? "Disable Force Start" : "Force Start",
                      onClick: () =>
                        TorrClient.setForceStart(hash, !torrentData.force_start).then(onSync),
                      checked: Boolean(torrentData.force_start),
                    },
                    {
                      label: "Recheck Files",
                      onClick: () => TorrClient.recheck(hash).then(onSync),
                    },
                    {
                      label: "Reannounce Trackers",
                      onClick: () => TorrClient.reannounce(hash).then(onSync),
                    },
                    {
                      label: "Change Category",
                      onClick: () => onChangeCategory(torrentWithHash),
                      dividerBefore: true,
                    },
                    {
                      label: "Manage Tags",
                      onClick: () => onManageTags(torrentWithHash),
                    },
                    {
                      label: "Rename Torrent",
                      onClick: () => onRename(torrentWithHash),
                    },
                    {
                      label: "Move Location",
                      onClick: () => onMoveLocation(torrentWithHash),
                    },
                    {
                      label: "Sequential Download",
                      onClick: () => TorrClient.toggleSequentialDownload(hash).then(onSync),
                      checked: Boolean(torrentData.seq_dl),
                      dividerBefore: true,
                    },
                    {
                      label: "First & Last Piece First",
                      onClick: () => TorrClient.toggleFirstLastPiecePrio(hash).then(onSync),
                      checked: Boolean(torrentData.f_l_piece_prio),
                    },
                    {
                      label: "Copy Magnet URI",
                      onClick: () => onCopyMagnet(torrentWithHash),
                      dividerBefore: true,
                    },
                    {
                      label: "Export .torrent",
                      onClick: () => onExport(torrentWithHash),
                    },
                    {
                      label: "Remove Torrent Only",
                      onClick: () => onDelete(torrentWithHash, false),
                      dividerBefore: true,
                    },
                    {
                      label: "Delete Torrent & Files",
                      onClick: () => onDelete(torrentWithHash, true),
                      danger: true,
                    },
                  ]}
                />

                <IconButton
                  aria-label={isPaused ? `Resume ${torrentData.name}` : `Pause ${torrentData.name}`}
                  icon={isPaused ? <IoPlay size={16} /> : <IoPause size={16} />}
                  size="sm"
                  minW="40px"
                  minH="40px"
                  borderRadius="10px"
                  variant={isPaused ? "solid" : "ghost"}
                  colorScheme="blue"
                  isLoading={pauseLoading}
                  onClick={() => togglePause()}
                />
              </Flex>
            </Flex>
          </Box>
        </Flex>
      </Box>
    );
  }
);

TorrentBox.displayName = "TorrentBox";

export const TorrentLoadingCard: React.FC = () => {
  const bg = useColorModeValue("#FFFFFF", "#1C1C1E");
  const borderColor = useColorModeValue(
    "rgba(60, 60, 67, 0.14)",
    "rgba(255, 255, 255, 0.12)"
  );

  return (
    <Box
      bg={bg}
      border="1px solid"
      borderColor={borderColor}
      borderRadius="16px"
      p={4}
    >
      <Flex justifyContent="space-between" mb={2}>
        <Skeleton height="18px" width="65%" borderRadius="md" />
        <Skeleton height="18px" width="70px" borderRadius="md" />
      </Flex>
      <Flex gap={3} mb={3}>
        <Skeleton height="12px" width="60px" />
        <Skeleton height="12px" width="80px" />
      </Flex>
      <Skeleton height="22px" width="25%" mb={2} />
      <Skeleton height="6px" width="100%" borderRadius="full" mb={3} />
      <Flex justifyContent="space-between" alignItems="center">
        <Skeleton height="14px" width="160px" />
        <Flex gap={2}>
          <Skeleton height="32px" width="32px" borderRadius="md" />
          <Skeleton height="32px" width="32px" borderRadius="md" />
        </Flex>
      </Flex>
    </Box>
  );
};

export default TorrentBox;
