import React, {
  ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Box, BoxProps } from "@chakra-ui/react";

export interface LiquidGlassTrackItem {
  key: string;
  label: string;
  ariaLabel?: string;
  content: (state: { isActive: boolean; isPreview: boolean }) => ReactNode;
}

export interface LiquidGlassTrackProps extends Omit<BoxProps, "onSelect"> {
  items: LiquidGlassTrackItem[];
  selectedIndex: number;
  onSelect: (index: number) => void;
  ariaLabel: string;
  variant?: "floating" | "embedded";
  role?: "tablist" | "navigation";
  itemRole?: "tab" | "button";
  paddingPx?: number;
  minItemHeight?: string | number;
  compact?: boolean;
}

const isMotionReduced = () => {
  if (typeof window === "undefined") return false;
  if (document.documentElement.dataset.reduceMotion === "true") return true;
  return Boolean(
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );
};

/**
 * Reusable interactive Liquid Glass track with a 60fps pointer-draggable
 * refractive pill lens, tactile press swell, and jelly settle spring.
 */
export const LiquidGlassTrack = ({
  items,
  selectedIndex,
  onSelect,
  ariaLabel,
  variant = "floating",
  role = "tablist",
  itemRole = "tab",
  paddingPx = 4,
  minItemHeight = 40,
  compact = false,
  className,
  ...boxProps
}: LiquidGlassTrackProps) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const lensRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const rafRef = useRef<number | null>(null);
  const prevIndexRef = useRef<number>(selectedIndex);
  const popTimerRef = useRef<number | null>(null);
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);

  const dragState = useRef({
    pointerId: -1,
    active: false,
    dragging: false,
    startX: 0,
    grabOffset: 0,
    lensX: 0,
    lensW: 0,
    lastX: 0,
    lastTime: 0,
    velocity: 0,
    nearestIndex: selectedIndex,
    suppressClick: false,
  });

  const hasSelection = selectedIndex >= 0 && selectedIndex < items.length;
  const safeSelected = hasSelection ? selectedIndex : 0;

  const triggerJellyPop = useCallback(() => {
    const lens = lensRef.current;
    if (!lens || isMotionReduced()) return;
    lens.classList.remove("iqbit-lens-pop");
    void lens.offsetWidth;
    lens.classList.add("iqbit-lens-pop");
    if (popTimerRef.current !== null) window.clearTimeout(popTimerRef.current);
    popTimerRef.current = window.setTimeout(() => {
      lens.classList.remove("iqbit-lens-pop");
    }, 360);
  }, []);

  const positionLensAtIndex = useCallback(
    (index: number, immediate = false) => {
      const lens = lensRef.current;
      const btn = itemRefs.current[index];
      if (!lens || !btn) return;

      const x = btn.offsetLeft;
      const w = btn.offsetWidth;

      if (immediate) {
        const prev = lens.style.transition;
        lens.style.transition = "none";
        lens.style.width = `${w}px`;
        lens.style.transform = `translate3d(${x}px, 0, 0)`;
        void lens.offsetWidth;
        lens.style.transition = prev;
      } else {
        lens.style.width = `${w}px`;
        lens.style.transform = `translate3d(${x}px, 0, 0)`;
      }

      lens.style.setProperty("--sheen-x", "32%");
      lens.style.setProperty("--sheen-y", "20%");
      dragState.current.lensX = x;
      dragState.current.lensW = w;
    },
    []
  );

  useLayoutEffect(() => {
    const changed = prevIndexRef.current !== selectedIndex;
    prevIndexRef.current = selectedIndex;
    positionLensAtIndex(safeSelected, false);
    if (changed && hasSelection) {
      triggerJellyPop();
    }
  }, [safeSelected, selectedIndex, hasSelection, items.length, positionLensAtIndex, triggerJellyPop]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const ro = new ResizeObserver(() => {
      if (!dragState.current.dragging) {
        positionLensAtIndex(safeSelected, true);
      }
    });
    ro.observe(track);
    return () => {
      ro.disconnect();
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (popTimerRef.current !== null) window.clearTimeout(popTimerRef.current);
    };
  }, [safeSelected, positionLensAtIndex]);

  const findNearestIndex = (centerX: number) => {
    let best = 0;
    let bestDist = Infinity;
    for (let i = 0; i < items.length; i++) {
      const el = itemRefs.current[i];
      if (!el) continue;
      const elCenter = el.offsetLeft + el.offsetWidth / 2;
      const dist = Math.abs(centerX - elCenter);
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    }
    return best;
  };

  const applyDragTransform = (clientX: number) => {
    const track = trackRef.current;
    const lens = lensRef.current;
    if (!track || !lens) return;

    const rect = track.getBoundingClientRect();
    const st = dragState.current;
    const minX = paddingPx;
    const maxX = Math.max(minX, rect.width - paddingPx - st.lensW);
    const rawX = clientX - rect.left - st.grabOffset;

    let x = rawX;
    if (rawX < minX) {
      x = minX + (rawX - minX) * 0.16;
    } else if (rawX > maxX) {
      x = maxX + (rawX - maxX) * 0.16;
    }

    const now = performance.now();
    const dt = Math.max(8, now - st.lastTime);
    const instVel = (x - st.lastX) / dt;
    st.velocity = st.velocity * 0.65 + instVel * 0.35;
    st.lastX = x;
    st.lastTime = now;
    st.lensX = x;

    let scaleX = 1;
    let scaleY = 1;
    if (!isMotionReduced()) {
      const stretch = Math.min(0.13, Math.abs(st.velocity) * 0.085);
      scaleX = 1 + stretch + 0.02;
      scaleY = 1 - stretch * 0.45 + 0.02;
    }

    const sheenPercent = Math.max(
      10,
      Math.min(90, ((clientX - rect.left - x) / Math.max(1, st.lensW)) * 100)
    );
    lens.style.setProperty("--sheen-x", `${sheenPercent.toFixed(1)}%`);
    lens.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0) scale(${scaleX.toFixed(
      3
    )}, ${scaleY.toFixed(3)})`;

    const nearest = findNearestIndex(x + st.lensW / 2);
    if (nearest !== st.nearestIndex) {
      st.nearestIndex = nearest;
      setPreviewIndex(nearest);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const track = trackRef.current;
    if (!track || items.length < 2) return;

    const rect = track.getBoundingClientRect();
    const st = dragState.current;
    const activeBtn = itemRefs.current[safeSelected];
    const lensLeft = activeBtn ? activeBtn.offsetLeft : paddingPx;
    const lensWidth = activeBtn ? activeBtn.offsetWidth : rect.width / items.length;
    const pointerLocalX = e.clientX - rect.left;

    st.pointerId = e.pointerId;
    st.active = true;
    st.dragging = false;
    st.suppressClick = false;
    st.startX = e.clientX;
    st.lensW = lensWidth;
    st.lensX = lensLeft;
    st.lastX = lensLeft;
    st.lastTime = performance.now();
    st.velocity = 0;
    st.nearestIndex = safeSelected;

    if (pointerLocalX >= lensLeft && pointerLocalX <= lensLeft + lensWidth) {
      st.grabOffset = pointerLocalX - lensLeft;
    } else {
      st.grabOffset = lensWidth / 2;
    }

    const lens = lensRef.current;
    if (lens && hasSelection) {
      lens.setAttribute("data-pressed", "true");
      if (!isMotionReduced()) {
        lens.style.transform = `translate3d(${lensLeft}px, 0, 0) scale(1.03, 1.07)`;
      }
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = dragState.current;
    if (!st.active || e.pointerId !== st.pointerId) return;

    if (!st.dragging && Math.abs(e.clientX - st.startX) >= 6) {
      st.dragging = true;
      st.suppressClick = true;
      trackRef.current?.setPointerCapture(e.pointerId);
      lensRef.current?.removeAttribute("data-pressed");
      lensRef.current?.setAttribute("data-dragging", "true");
      setPreviewIndex(st.nearestIndex);
    }

    if (!st.dragging) return;
    const clientX = e.clientX;
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => applyDragTransform(clientX));
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = dragState.current;
    if (!st.active || e.pointerId !== st.pointerId) return;

    const wasDragging = st.dragging;
    const targetIndex = st.nearestIndex;
    st.active = false;
    st.dragging = false;
    st.pointerId = -1;

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    const lens = lensRef.current;
    lens?.removeAttribute("data-pressed");

    if (wasDragging) {
      try {
        trackRef.current?.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture already ended
      }
      lens?.removeAttribute("data-dragging");
      setPreviewIndex(null);
      positionLensAtIndex(targetIndex, false);
      triggerJellyPop();
      if (targetIndex !== selectedIndex) {
        onSelect(targetIndex);
      }
    } else if (hasSelection) {
      positionLensAtIndex(safeSelected, false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (items.length === 0) return;
    let next: number | null = null;
    if (e.key === "ArrowRight") next = (safeSelected + 1) % items.length;
    else if (e.key === "ArrowLeft")
      next = (safeSelected - 1 + items.length) % items.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = items.length - 1;

    if (next !== null) {
      e.preventDefault();
      onSelect(next);
      itemRefs.current[next]?.focus();
    }
  };

  const activeVisualIndex =
    previewIndex !== null ? previewIndex : hasSelection ? safeSelected : -1;
  const surfaceClass =
    variant === "embedded" ? "liquid-glass-embedded" : "liquid-glass-surface";

  return (
    <Box
      ref={trackRef}
      role={role}
      aria-label={ariaLabel}
      className={`${surfaceClass} liquid-glass-track${
        className ? ` ${className}` : ""
      }`}
      display="grid"
      gridTemplateColumns={`repeat(${Math.max(1, items.length)}, minmax(0, 1fr))`}
      alignItems="center"
      p={`${paddingPx}px`}
      borderRadius="9999px"
      position="relative"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      onKeyDown={handleKeyDown}
      {...boxProps}
    >
      <div
        ref={lensRef}
        aria-hidden="true"
        className="liquid-glass-lens"
        style={{
          top: `${paddingPx}px`,
          bottom: `${paddingPx}px`,
          opacity: hasSelection || previewIndex !== null ? 1 : 0,
        }}
      />
      {items.map((item, idx) => {
        const isActive = idx === activeVisualIndex;
        const isSelected = idx === selectedIndex;
        return (
          <button
            key={item.key}
            ref={(el) => {
              itemRefs.current[idx] = el;
            }}
            type="button"
            role={itemRole}
            aria-selected={itemRole === "tab" ? isSelected : undefined}
            aria-current={itemRole === "button" && isSelected ? "page" : undefined}
            aria-label={item.ariaLabel || item.label}
            tabIndex={itemRole === "tab" ? (isSelected || (!hasSelection && idx === 0) ? 0 : -1) : 0}
            onClick={(e) => {
              if (dragState.current.suppressClick) {
                e.preventDefault();
                dragState.current.suppressClick = false;
                return;
              }
              onSelect(idx);
            }}
            style={{
              position: "relative",
              zIndex: 2,
              display: "flex",
              flexDirection: compact ? "row" : "column",
              alignItems: "center",
              justifyContent: "center",
              minHeight:
                typeof minItemHeight === "number"
                  ? `${minItemHeight}px`
                  : minItemHeight,
              padding: compact ? "6px 12px" : "6px 8px",
              borderRadius: "9999px",
              background: "transparent",
              border: "none",
              width: "100%",
              minWidth: 0,
              color: "inherit",
              transition: "color 160ms ease, opacity 160ms ease",
              WebkitTapHighlightColor: "transparent",
            }}
          >
            {item.content({ isActive, isPreview: previewIndex === idx })}
          </button>
        );
      })}
    </Box>
  );
};

export default LiquidGlassTrack;
