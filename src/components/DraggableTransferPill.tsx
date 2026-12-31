import React, { useCallback, useEffect, useRef } from "react";
import {
  Box,
  Divider,
  Flex,
  IconButton,
  Text,
  Tooltip,
  useColorModeValue,
} from "@chakra-ui/react";
import {
  IoAdd,
  IoArrowDown,
  IoArrowUp,
  IoPause,
  IoPlay,
  IoReorderTwo,
  IoSpeedometer,
  IoSpeedometerOutline,
} from "react-icons/io5";
import { useNavigate } from "react-router-dom";
import { useTransferState } from "./TransferStateProvider";
import { useLiquidGlass } from "./LiquidGlassProvider";
import { formatSpeed } from "../utils/createETAString";

const PILL_POS_KEY = "iqbit-pill-offset-v1";

interface Offset {
  x: number;
  y: number;
}

const DraggableTransferPill: React.FC = () => {
  const { showDesktopPill, reduceMotion } = useLiquidGlass();
  const {
    serverState,
    toggleAltSpeed,
    isTogglingAltSpeed,
    resumeAll,
    pauseAll,
    addModalDisclosure,
  } = useTransferState();
  const navigate = useNavigate();

  const pillRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const sheenRafRef = useRef<number | null>(null);
  const offsetRef = useRef<Offset>({ x: 0, y: 0 });
  const dragRef = useRef({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  const textColor = useColorModeValue("gray.900", "white");
  const mutedColor = useColorModeValue("gray.600", "gray.300");
  const dividerColor = useColorModeValue(
    "rgba(15, 23, 42, 0.14)",
    "rgba(255, 255, 255, 0.16)"
  );

  const clampOffset = useCallback((raw: Offset): Offset => {
    const el = pillRef.current;
    if (!el) return raw;
    const width = el.offsetWidth || 320;
    const height = el.offsetHeight || 52;
    const margin = 12;
    const minX = -(window.innerWidth - width - 24 - margin);
    const maxX = 24 - margin;
    const minY = -(window.innerHeight - height - 20 - margin);
    const maxY = 20 - margin;
    return {
      x: Math.max(Math.min(0, minX), Math.min(maxX, raw.x)),
      y: Math.max(Math.min(0, minY), Math.min(maxY, raw.y)),
    };
  }, []);

  const applyTransform = useCallback(
    (pos: Offset, immediate = false, scale = 1) => {
      const el = pillRef.current;
      if (!el) return;
      offsetRef.current = pos;
      if (immediate || reduceMotion) {
        el.style.transition = "none";
      } else {
        el.style.transition = "transform 320ms cubic-bezier(0.22, 1, 0.36, 1)";
      }
      const scalePart = !reduceMotion && scale !== 1 ? ` scale(${scale})` : "";
      el.style.transform = `translate3d(${pos.x.toFixed(1)}px, ${pos.y.toFixed(
        1
      )}px, 0)${scalePart}`;
    },
    [reduceMotion]
  );

  useEffect(() => {
    if (!showDesktopPill) return;
    try {
      const saved = window.localStorage.getItem(PILL_POS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Offset;
        if (typeof parsed.x === "number" && typeof parsed.y === "number") {
          const clamped = clampOffset(parsed);
          applyTransform(clamped, true);
        }
      }
    } catch {
      // Ignore malformed storage
    }

    const onResize = () => {
      applyTransform(clampOffset(offsetRef.current), true);
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (sheenRafRef.current !== null) cancelAnimationFrame(sheenRafRef.current);
    };
  }, [showDesktopPill, clampOffset, applyTransform]);

  if (!showDesktopPill) return null;

  const updateSheen = (clientX: number, clientY: number) => {
    if (reduceMotion) return;
    const el = pillRef.current;
    if (!el) return;
    if (sheenRafRef.current !== null) cancelAnimationFrame(sheenRafRef.current);
    sheenRafRef.current = requestAnimationFrame(() => {
      const rect = el.getBoundingClientRect();
      const xPct = Math.max(0, Math.min(100, ((clientX - rect.left) / Math.max(1, rect.width)) * 100));
      const yPct = Math.max(0, Math.min(100, ((clientY - rect.top) / Math.max(1, rect.height)) * 100));
      el.style.setProperty("--sheen-x", `${xPct.toFixed(1)}%`);
      el.style.setProperty("--sheen-y", `${yPct.toFixed(1)}%`);
    });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if ((e.target as HTMLElement).closest("button")) return;

    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origX: offsetRef.current.x,
      origY: offsetRef.current.y,
    };
    pillRef.current?.setPointerCapture(e.pointerId);
    pillRef.current?.setAttribute("data-dragging", "true");
    applyTransform(offsetRef.current, true, 1.03);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    updateSheen(e.clientX, e.clientY);
    const st = dragRef.current;
    if (!st.active || e.pointerId !== st.pointerId) return;
    const dx = e.clientX - st.startX;
    const dy = e.clientY - st.startY;
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      applyTransform(
        clampOffset({ x: st.origX + dx, y: st.origY + dy }),
        true,
        1.03
      );
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = dragRef.current;
    if (!st.active || e.pointerId !== st.pointerId) return;
    st.active = false;
    try {
      pillRef.current?.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
    pillRef.current?.removeAttribute("data-dragging");
    const clamped = clampOffset(offsetRef.current);
    applyTransform(clamped, false, 1);
    try {
      window.localStorage.setItem(PILL_POS_KEY, JSON.stringify(clamped));
    } catch {
      // Ignore storage quota errors
    }
  };

  const handlePointerLeave = () => {
    pillRef.current?.style.setProperty("--sheen-x", "50%");
    pillRef.current?.style.setProperty("--sheen-y", "0%");
  };

  const resetPosition = () => {
    applyTransform({ x: 0, y: 0 }, false, 1);
    try {
      window.localStorage.removeItem(PILL_POS_KEY);
    } catch {
      // Ignore
    }
  };

  const altActive = Boolean(serverState.use_alt_speed_limits);

  return (
    <Flex
      ref={pillRef}
      role="region"
      aria-label="Floating transfer dock (draggable)"
      className="liquid-glass-surface liquid-draggable"
      position="fixed"
      right="24px"
      bottom="20px"
      zIndex={40}
      alignItems="center"
      gap={2}
      px={2.5}
      py={1.5}
      borderRadius="9999px"
      cursor="grab"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerLeave}
      onDoubleClick={(e) => {
        if (!(e.target as HTMLElement).closest("button")) {
          resetPosition();
        }
      }}
    >
      <Tooltip label="Drag to move dock (double-click to reset)" hasArrow>
        <Box
          color={mutedColor}
          display="flex"
          alignItems="center"
          pl={0.5}
          pr={0.5}
          aria-hidden="true"
        >
          <IoReorderTwo size={18} />
        </Box>
      </Tooltip>

      <Flex alignItems="center" gap={3} px={1} className="tabular-nums">
        <Flex alignItems="center" gap={1} fontSize="xs" fontWeight={600} color={textColor}>
          <IoArrowDown size={13} color="#007AFF" aria-hidden="true" />
          <Text as="span" whiteSpace="nowrap">
            {formatSpeed(serverState.dl_info_speed)}
          </Text>
        </Flex>
        <Flex alignItems="center" gap={1} fontSize="xs" fontWeight={600} color={textColor}>
          <IoArrowUp size={13} color="#1F8A42" aria-hidden="true" />
          <Text as="span" whiteSpace="nowrap">
            {formatSpeed(serverState.up_info_speed)}
          </Text>
        </Flex>
      </Flex>

      <Divider orientation="vertical" height="20px" borderColor={dividerColor} />

      <Flex alignItems="center" gap={0.5}>
        <Tooltip
          label={
            altActive
              ? "Alternative speed limits: ON (click to disable)"
              : "Alternative speed limits: OFF (click to enable)"
          }
          hasArrow
        >
          <IconButton
            aria-label={
              altActive
                ? "Disable alternative speed limits"
                : "Enable alternative speed limits"
            }
            aria-pressed={altActive}
            icon={
              altActive ? (
                <IoSpeedometer size={17} />
              ) : (
                <IoSpeedometerOutline size={17} />
              )
            }
            size="sm"
            borderRadius="full"
            variant={altActive ? "solid" : "ghost"}
            colorScheme={altActive ? "orange" : "gray"}
            color={altActive ? "white" : textColor}
            isLoading={isTogglingAltSpeed}
            onClick={toggleAltSpeed}
          />
        </Tooltip>

        <Tooltip label="Resume all torrents" hasArrow>
          <IconButton
            aria-label="Resume all torrents"
            icon={<IoPlay size={16} />}
            size="sm"
            borderRadius="full"
            variant="ghost"
            color={textColor}
            onClick={resumeAll}
          />
        </Tooltip>

        <Tooltip label="Pause all torrents" hasArrow>
          <IconButton
            aria-label="Pause all torrents"
            icon={<IoPause size={16} />}
            size="sm"
            borderRadius="full"
            variant="ghost"
            color={textColor}
            onClick={pauseAll}
          />
        </Tooltip>

        <Tooltip label="Add torrent" hasArrow>
          <IconButton
            aria-label="Add torrent"
            icon={<IoAdd size={19} />}
            size="sm"
            borderRadius="full"
            colorScheme="blue"
            onClick={() => {
              navigate("/");
              addModalDisclosure.onOpen();
            }}
          />
        </Tooltip>
      </Flex>
    </Flex>
  );
};

export default DraggableTransferPill;
