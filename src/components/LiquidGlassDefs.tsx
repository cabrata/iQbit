import React, { useEffect, useState } from "react";

/**
 * Generates a compact convex rounded-bezel normal displacement map on an
 * offscreen canvas. Interior pixels remain strictly neutral (128,128) so text
 * and icons stay sharp while edge pixels refract outward like a curved lens.
 */
function buildConvexDisplacementMap(
  width: number,
  height: number,
  bezelRatio: number
): string {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  const img = ctx.createImageData(width, height);
  const data = img.data;
  const radius = Math.min(width, height) * 0.48;
  const bezel = Math.max(4, Math.min(width, height) * bezelRatio);
  const halfW = width / 2;
  const halfH = height / 2;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const px = x + 0.5 - halfW;
      const py = y + 0.5 - halfH;

      // Signed distance to rounded rectangle (pill shape)
      const qx = Math.abs(px) - (halfW - radius);
      const qy = Math.abs(py) - (halfH - radius);
      const ox = Math.max(qx, 0);
      const oy = Math.max(qy, 0);
      const outDist = Math.hypot(ox, oy);
      const inDist = Math.min(Math.max(qx, qy), 0);
      const sdf = outDist + inDist - radius; // negative inside

      const distFromEdge = -sdf;
      let dx = 0;
      let dy = 0;

      if (distFromEdge >= 0 && distFromEdge < bezel) {
        // Compute outward unit normal of rounded rect
        let nx = 0;
        let ny = 0;
        if (outDist > 0.0001) {
          nx = (ox / outDist) * (px >= 0 ? 1 : -1);
          ny = (oy / outDist) * (py >= 0 ? 1 : -1);
        } else if (qx > qy) {
          nx = px >= 0 ? 1 : -1;
        } else {
          ny = py >= 0 ? 1 : -1;
        }

        // Smooth convex bezel refraction profile (Snell-inspired)
        const u = 1 - distFromEdge / bezel; // 0 inside -> 1 at outer rim
        const mag = Math.pow(Math.sin(u * (Math.PI / 2)), 1.6);
        // Negative normal pulls sampled pixels slightly outward (magnifying rim)
        dx = -nx * mag;
        dy = -ny * mag;
      }

      const i = (y * width + x) * 4;
      data[i] = Math.round(128 + dx * 127);
      data[i + 1] = Math.round(128 + dy * 127);
      data[i + 2] = 128;
      data[i + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL("image/png");
}

const LiquidGlassDefs: React.FC = () => {
  const [maps, setMaps] = useState<{ bar: string; lens: string } | null>(null);

  useEffect(() => {
    try {
      const bar = buildConvexDisplacementMap(128, 64, 0.24);
      const lens = buildConvexDisplacementMap(96, 64, 0.34);
      if (bar && lens) {
        setMaps({ bar, lens });
      }
    } catch {
      // Fallback cleanly to CSS backdrop-filter blur if canvas is unavailable
    }
  }, []);

  if (!maps) return null;

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width="0"
      height="0"
      style={{
        position: "fixed",
        width: 0,
        height: 0,
        overflow: "hidden",
        pointerEvents: "none",
      }}
    >
      <defs>
        <filter
          id="iqbit-glass-bar"
          x="0%"
          y="0%"
          width="100%"
          height="100%"
          colorInterpolationFilters="sRGB"
        >
          <feImage
            href={maps.bar}
            x="0"
            y="0"
            width="100%"
            height="100%"
            preserveAspectRatio="none"
            result="bezelMap"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="bezelMap"
            scale="14"
            xChannelSelector="R"
            yChannelSelector="G"
            result="refracted"
          />
        </filter>
        <filter
          id="iqbit-glass-lens"
          x="0%"
          y="0%"
          width="100%"
          height="100%"
          colorInterpolationFilters="sRGB"
        >
          <feImage
            href={maps.lens}
            x="0"
            y="0"
            width="100%"
            height="100%"
            preserveAspectRatio="none"
            result="lensMap"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="lensMap"
            scale="22"
            xChannelSelector="R"
            yChannelSelector="G"
            result="refracted"
          />
        </filter>
      </defs>
    </svg>
  );
};

export default LiquidGlassDefs;
