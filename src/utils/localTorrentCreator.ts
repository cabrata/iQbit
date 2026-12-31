/**
 * Pure TypeScript BitTorrent v1 (.torrent) creator for in-browser hashing.
 * Uses chunked reads and WebCrypto SHA-1 when available (HTTPS / localhost),
 * with a pure-JS FIPS 180-4 SHA-1 fallback for plain HTTP LAN deployments.
 */

type BencodeValue =
  | number
  | string
  | Uint8Array
  | BencodeValue[]
  | { [key: string]: BencodeValue };

const textEncoder = new TextEncoder();

function concatBytes(chunks: Uint8Array[]): Uint8Array {
  let total = 0;
  for (let i = 0; i < chunks.length; i++) {
    total += chunks[i].length;
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (let i = 0; i < chunks.length; i++) {
    out.set(chunks[i], offset);
    offset += chunks[i].length;
  }
  return out;
}

function encodeBencode(value: BencodeValue): Uint8Array {
  if (typeof value === "number") {
    return textEncoder.encode(`i${Math.floor(value)}e`);
  }
  if (typeof value === "string") {
    const bytes = textEncoder.encode(value);
    return concatBytes([textEncoder.encode(`${bytes.length}:`), bytes]);
  }
  if (value instanceof Uint8Array) {
    return concatBytes([textEncoder.encode(`${value.length}:`), value]);
  }
  if (Array.isArray(value)) {
    const parts: Uint8Array[] = [textEncoder.encode("l")];
    for (let i = 0; i < value.length; i++) {
      parts.push(encodeBencode(value[i]));
    }
    parts.push(textEncoder.encode("e"));
    return concatBytes(parts);
  }
  const keys = Object.keys(value).sort();
  const parts: Uint8Array[] = [textEncoder.encode("d")];
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    if (value[k] === undefined) continue;
    parts.push(encodeBencode(k));
    parts.push(encodeBencode(value[k]));
  }
  parts.push(textEncoder.encode("e"));
  return concatBytes(parts);
}

function bytesToHex(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, "0");
  }
  return out;
}

/**
 * Pure TypeScript FIPS 180-4 SHA-1 implementation (ES5-safe, zero dependencies).
 * Used automatically when WebCrypto crypto.subtle is unavailable (e.g. HTTP LAN).
 */
export function sha1Pure(data: Uint8Array): Uint8Array {
  const len = data.length;
  const bitLenHi = Math.floor((len * 8) / 0x100000000);
  const bitLenLo = (len * 8) >>> 0;

  // Pad with 0x80, zeros, then 64-bit big-endian bit length
  const paddedLen = Math.ceil((len + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(data, 0);
  padded[len] = 0x80;

  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, bitLenHi, false);
  view.setUint32(paddedLen - 4, bitLenLo, false);

  let h0 = 0x67452301;
  let h1 = 0xefcdab89;
  let h2 = 0x98badcfe;
  let h3 = 0x10325476;
  let h4 = 0xc3d2e1f0;

  const w = new Int32Array(80);

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getInt32(offset + i * 4, false);
    }
    for (let i = 16; i < 80; i++) {
      const n = w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16];
      w[i] = (n << 1) | (n >>> 31);
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;

    for (let i = 0; i < 80; i++) {
      let f = 0;
      let k = 0;
      if (i < 20) {
        f = (b & c) | (~b & d);
        k = 0x5a827999;
      } else if (i < 40) {
        f = b ^ c ^ d;
        k = 0x6ed9eba1;
      } else if (i < 60) {
        f = (b & c) | (b & d) | (c & d);
        k = 0x8f1bbcdc;
      } else {
        f = b ^ c ^ d;
        k = 0xca62c1d6;
      }

      const temp = (((a << 5) | (a >>> 27)) + f + e + k + w[i]) | 0;
      e = d;
      d = c;
      c = (b << 30) | (b >>> 2);
      b = a;
      a = temp;
    }

    h0 = (h0 + a) | 0;
    h1 = (h1 + b) | 0;
    h2 = (h2 + c) | 0;
    h3 = (h3 + d) | 0;
    h4 = (h4 + e) | 0;
  }

  const digest = new Uint8Array(20);
  const outView = new DataView(digest.buffer);
  outView.setInt32(0, h0, false);
  outView.setInt32(4, h1, false);
  outView.setInt32(8, h2, false);
  outView.setInt32(12, h3, false);
  outView.setInt32(16, h4, false);
  return digest;
}

async function sha1Digest(
  bytes: Uint8Array,
  yieldCounter: { n: number }
): Promise<Uint8Array> {
  const hasSubtle =
    typeof crypto !== "undefined" &&
    Boolean(crypto.subtle) &&
    typeof crypto.subtle.digest === "function";

  if (hasSubtle) {
    const bufferSlice = bytes.buffer.slice(
      bytes.byteOffset,
      bytes.byteOffset + bytes.byteLength
    );
    const digest = await crypto.subtle.digest("SHA-1", bufferSlice);
    return new Uint8Array(digest);
  }

  // Fallback for non-secure HTTP origins where WebCrypto subtle is undefined
  yieldCounter.n += 1;
  if (yieldCounter.n % 2 === 0) {
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
  }
  return sha1Pure(bytes);
}

export function pickAutoPieceLength(totalSize: number): number {
  const KiB = 1024;
  const MiB = 1024 * 1024;
  if (totalSize <= 16 * MiB) return 16 * KiB;
  if (totalSize <= 64 * MiB) return 64 * KiB;
  if (totalSize <= 256 * MiB) return 256 * KiB;
  if (totalSize <= 512 * MiB) return 512 * KiB;
  if (totalSize <= 1024 * MiB) return 1 * MiB;
  if (totalSize <= 2048 * MiB) return 2 * MiB;
  if (totalSize <= 4096 * MiB) return 4 * MiB;
  return 8 * MiB;
}

export interface LocalTorrentOptions {
  files: File[];
  name?: string;
  pieceLength?: number; // 0 = auto
  trackers?: string[];
  urlSeeds?: string[];
  comment?: string;
  source?: string;
  isPrivate?: boolean;
  onProgress?: (progress: number, hashedBytes: number, totalBytes: number) => void;
  signal?: AbortSignal;
}

export interface LocalTorrentResult {
  blob: Blob;
  filename: string;
  infoHash: string;
  magnetUri: string;
  pieceCount: number;
  pieceLength: number;
  totalSize: number;
  name: string;
}

export async function createLocalTorrent(
  opts: LocalTorrentOptions
): Promise<LocalTorrentResult> {
  if (!opts.files || opts.files.length === 0) {
    throw new Error("Select at least one file or folder first.");
  }

  let totalSize = 0;
  for (let i = 0; i < opts.files.length; i++) {
    totalSize += opts.files[i].size;
  }

  const pieceLength =
    opts.pieceLength && opts.pieceLength > 0
      ? opts.pieceLength
      : pickAutoPieceLength(totalSize);

  const isMultiFile =
    opts.files.length > 1 ||
    Boolean((opts.files[0] as File & { webkitRelativePath?: string }).webkitRelativePath);

  const firstRel =
    (opts.files[0] as File & { webkitRelativePath?: string }).webkitRelativePath || "";
  const inferredFolder = firstRel.includes("/") ? firstRel.split("/")[0] : "";
  const torrentName =
    opts.name?.trim() ||
    (isMultiFile ? inferredFolder || "bundle" : opts.files[0].name);

  // Hash piece stream across all selected files without loading all files into RAM
  const pieceHashes: Uint8Array[] = [];
  const yieldCounter = { n: 0 };
  let pending = new Uint8Array(0);
  let hashedBytes = 0;

  for (let fIdx = 0; fIdx < opts.files.length; fIdx++) {
    const file = opts.files[fIdx];
    let fileOffset = 0;

    while (fileOffset < file.size) {
      if (opts.signal?.aborted) {
        throw new Error("Torrent creation cancelled.");
      }

      const needed = pieceLength - pending.length;
      const take = Math.min(needed, file.size - fileOffset);
      const sliceBuf = await file.slice(fileOffset, fileOffset + take).arrayBuffer();
      const sliceBytes = new Uint8Array(sliceBuf);
      fileOffset += take;

      if (pending.length === 0 && sliceBytes.length === pieceLength) {
        pieceHashes.push(await sha1Digest(sliceBytes, yieldCounter));
        hashedBytes += sliceBytes.length;
        opts.onProgress?.(
          totalSize > 0 ? hashedBytes / totalSize : 1,
          hashedBytes,
          totalSize
        );
      } else {
        const combined = new Uint8Array(pending.length + sliceBytes.length);
        combined.set(pending, 0);
        combined.set(sliceBytes, pending.length);
        pending = combined;

        if (pending.length === pieceLength) {
          pieceHashes.push(await sha1Digest(pending, yieldCounter));
          pending = new Uint8Array(0);
          hashedBytes += pieceLength;
          opts.onProgress?.(
            totalSize > 0 ? hashedBytes / totalSize : 1,
            hashedBytes,
            totalSize
          );
        }
      }
    }
  }

  if (pending.length > 0) {
    pieceHashes.push(await sha1Digest(pending, yieldCounter));
    hashedBytes += pending.length;
    opts.onProgress?.(1, hashedBytes, totalSize);
  }

  const pieces = concatBytes(pieceHashes);

  const info: { [key: string]: BencodeValue } = {
    name: torrentName,
    "piece length": pieceLength,
    pieces,
  };

  if (opts.isPrivate) {
    info.private = 1;
  }
  if (opts.source?.trim()) {
    info.source = opts.source.trim();
  }

  if (isMultiFile) {
    info.files = opts.files.map((file) => {
      const rawRel =
        (file as File & { webkitRelativePath?: string }).webkitRelativePath ||
        file.name;
      const parts = rawRel.split("/").filter(Boolean);
      const pathParts =
        inferredFolder && parts[0] === inferredFolder && parts.length > 1
          ? parts.slice(1)
          : parts;
      return {
        length: file.size,
        path: pathParts,
      };
    });
  } else {
    info.length = opts.files[0].size;
  }

  const cleanTrackers = (opts.trackers || [])
    .map((t) => t.trim())
    .filter(Boolean);
  const cleanUrlSeeds = (opts.urlSeeds || [])
    .map((u) => u.trim())
    .filter(Boolean);

  const meta: { [key: string]: BencodeValue } = {
    "created by": "iQbit WebUI",
    "creation date": Math.floor(Date.now() / 1000),
    info,
  };

  if (cleanTrackers.length > 0) {
    meta.announce = cleanTrackers[0];
    meta["announce-list"] = cleanTrackers.map((t) => [t]);
  }
  if (cleanUrlSeeds.length === 1) {
    meta["url-list"] = cleanUrlSeeds[0];
  } else if (cleanUrlSeeds.length > 1) {
    meta["url-list"] = cleanUrlSeeds;
  }
  if (opts.comment?.trim()) {
    meta.comment = opts.comment.trim();
  }

  const infoEncoded = encodeBencode(info);
  const hashBytes = await sha1Digest(infoEncoded, yieldCounter);
  const infoHash = bytesToHex(hashBytes);

  const torrentBytes = encodeBencode(meta);
  const blob = new Blob([torrentBytes], { type: "application/x-bittorrent" });
  const filename = `${torrentName}.torrent`;

  const magnetParams: string[] = [
    `xt=urn:btih:${infoHash}`,
    `dn=${encodeURIComponent(torrentName)}`,
  ];
  if (totalSize > 0) {
    magnetParams.push(`xl=${totalSize}`);
  }
  for (let i = 0; i < cleanTrackers.length; i++) {
    magnetParams.push(`tr=${encodeURIComponent(cleanTrackers[i])}`);
  }
  for (let i = 0; i < cleanUrlSeeds.length; i++) {
    magnetParams.push(`ws=${encodeURIComponent(cleanUrlSeeds[i])}`);
  }

  return {
    blob,
    filename,
    infoHash,
    magnetUri: `magnet:?${magnetParams.join("&")}`,
    pieceCount: pieceHashes.length,
    pieceLength,
    totalSize,
    name: torrentName,
  };
}
