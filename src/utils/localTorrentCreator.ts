/**
 * Pure TypeScript BitTorrent v1 (.torrent) creator for in-browser hashing.
 * Uses chunked reads and WebCrypto SHA-1 so large files stay memory-safe.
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
        const digest = await crypto.subtle.digest("SHA-1", sliceBytes);
        pieceHashes.push(new Uint8Array(digest));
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
          const digest = await crypto.subtle.digest("SHA-1", pending);
          pieceHashes.push(new Uint8Array(digest));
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
    const digest = await crypto.subtle.digest("SHA-1", pending);
    pieceHashes.push(new Uint8Array(digest));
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
  const hashBuf = await crypto.subtle.digest("SHA-1", infoEncoded);
  const infoHash = bytesToHex(new Uint8Array(hashBuf));

  const torrentBytes = encodeBencode(meta);
  const blob = new Blob([torrentBytes], { type: "application/x-bittorrent" });
  const filename = `${torrentName}.torrent`;

  const magnetParams: string[] = [
    `xt=urn:btih:${infoHash}`,
    `dn=${encodeURIComponent(torrentName)}`,
  ];
  for (let i = 0; i < cleanTrackers.length; i++) {
    magnetParams.push(`tr=${encodeURIComponent(cleanTrackers[i])}`);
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
