import React, { memo } from "react";
import {
  Badge,
  Box,
  Checkbox,
  Flex,
  IconButton,
  Progress,
  Text,
  Tooltip,
  useColorModeValue,
  useDisclosure,
} from "@chakra-ui/react";
import {
  IoEllipsisHorizontal,
  IoPause,
  IoPlay,
  IoTrashOutline,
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
import {
  buildTorrentMenuOptions,
  TorrentItemActions,
} from "../utils/buildTorrentMenuOptions";

export interface TorrentCompactRowProps extends TorrentItemActions {
  torrentData: TorrTorrentInfo;
  hash: string;
  isSelected?: boolean;
  onToggleSelect?: (hash: string) => void;
  isActiveInspector?: boolean;
}

const TorrentCompactRow = memo(
  ({
    torrentData,
    hash,
    isSelected = false,
    onToggleSelect,
    isActiveInspector = false,
    onInspect,
    onRename,
    onDelete,
    onChangeCategory,
    onManageTags,
    onMoveLocation,
    onSetLimits,
    onCopyMagnet,
    onCopyHash,
    onCopyName,
    onExport,
    onRunAction,
    onSync,
  }: TorrentCompactRowProps) => {
    const hoverBg = useColorModeValue("rgba(0, 122, 255, 0.05)", "rgba(255, 255, 255, 0.05)");
    const activeBg = useColorModeValue("rgba(0, 122, 255, 0.09)", "rgba(0, 122, 255, 0.16)");
    const borderColor = useColorModeValue(
      "rgba(60, 60, 67, 0.1)",
      "rgba(255, 255, 255, 0.08)"
    );
    const mutedColor = useColorModeValue("#5B616E", "#A1A7B3");
    const actionSheet = useDisclosure();

    const isPaused = isTorrentPausedState(torrentData.state);
    const isDone = (torrentData.progress || 0) >= 1;
    const stateMeta = stateDictionary[torrentData.state] || stateDictionary.unknown;
    const etaStr = formatETA(torrentData.eta);
    const torrentWithHash: TorrTorrentInfo = { ...torrentData, hash };
    const menuOptions = buildTorrentMenuOptions({
      torrent: torrentWithHash,
      hash,
      isPaused,
      actions: {
        onInspect,
        onRename,
        onDelete,
        onChangeCategory,
        onManageTags,
        onMoveLocation,
        onSetLimits,
        onCopyMagnet,
        onCopyHash,
        onCopyName,
        onExport,
        onRunAction,
        onSync,
      },
    });

    const { mutate: togglePause, isLoading: pauseLoading } = useMutation(
      ["compactTogglePause", hash],
      () => (isPaused ? TorrClient.resume(hash) : TorrClient.pause(hash)),
      { onSuccess: () => { setTimeout(onSync, 150); } }
    );

    return (
      <Flex
        alignItems="center"
        gap={3}
        px={4}
        py={2.5}
        borderBottom="1px solid"
        borderColor={borderColor}
        bg={isActiveInspector || isSelected ? activeBg : "transparent"}
        _hover={{ bg: isActiveInspector || isSelected ? activeBg : hoverBg }}
        transition="background-color 120ms ease"
        className="tabular-nums"
        onContextMenu={(e) => {
          e.preventDefault();
          actionSheet.onOpen();
        }}
      >
        {onToggleSelect && (
          <Checkbox
            isChecked={isSelected}
            onChange={() => onToggleSelect(hash)}
            aria-label={`Select ${torrentData.name}`}
          />
        )}

        <Box flex={1} minW={0}>
          <Text
            as="button"
            type="button"
            onClick={() => onInspect(torrentWithHash)}
            textAlign="left"
            fontSize="sm"
            fontWeight={600}
            noOfLines={1}
            _hover={{ color: "blue.500" }}
            display="block"
            w="100%"
          >
            {torrentData.name}
          </Text>
          <Flex alignItems="center" gap={2} fontSize="xs" color={mutedColor} mt={0.5}>
            <Badge
              colorScheme={getStateColorScheme(torrentData.state)}
              fontSize="10px"
              borderRadius="5px"
              px={1.5}
            >
              {stateMeta.short}
            </Badge>
            <span>{formatBytes(torrentData.total_size)}</span>
            {torrentData.category && <span>{torrentData.category}</span>}
          </Flex>
        </Box>

        <Box w="120px" display={{ base: "none", sm: "block" }}>
          <Flex justifyContent="space-between" fontSize="xs" mb={1}>
            <Text fontWeight={600}>{(100 * (torrentData.progress || 0)).toFixed(0)}%</Text>
            <Text color={mutedColor}>{etaStr || (isDone ? "Done" : "Inf")}</Text>
          </Flex>
          <Progress
            value={100 * (torrentData.progress || 0)}
            size="xs"
            borderRadius="full"
            colorScheme={isDone ? "green" : "blue"}
          />
        </Box>

        <Box w="88px" textAlign="right" fontSize="xs" display={{ base: "none", md: "block" }}>
          <Text fontWeight={600} color={torrentData.dlspeed > 0 ? "blue.500" : mutedColor}>
            {formatSpeed(torrentData.dlspeed)}
          </Text>
          <Text color={torrentData.upspeed > 0 ? "green.500" : mutedColor}>
            {formatSpeed(torrentData.upspeed)}
          </Text>
        </Box>

        <Text
          w="50px"
          textAlign="right"
          fontSize="xs"
          color={mutedColor}
          display={{ base: "none", lg: "block" }}
        >
          {(torrentData.ratio || 0).toFixed(2)}
        </Text>

        <Flex gap={1} flexShrink={0}>
          <Tooltip label="Delete torrent" hasArrow>
            <IconButton
              aria-label={`Delete ${torrentData.name}`}
              icon={<IoTrashOutline size={15} />}
              size="sm"
              variant="ghost"
              colorScheme="red"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(torrentWithHash, false);
              }}
            />
          </Tooltip>
          <IconButton
            aria-label={isPaused ? `Resume ${torrentData.name}` : `Pause ${torrentData.name}`}
            icon={isPaused ? <IoPlay size={14} /> : <IoPause size={14} />}
            size="sm"
            variant={isPaused ? "solid" : "ghost"}
            colorScheme="blue"
            isLoading={pauseLoading}
            onClick={() => togglePause()}
          />
          <IosActionSheet
            disclosure={actionSheet}
            trigger={
              <IconButton
                aria-label={`Actions for ${torrentData.name}`}
                icon={<IoEllipsisHorizontal size={16} />}
                size="sm"
                variant="ghost"
              />
            }
            options={menuOptions}
          />
        </Flex>
      </Flex>
    );
  }
);

TorrentCompactRow.displayName = "TorrentCompactRow";

export default TorrentCompactRow;
