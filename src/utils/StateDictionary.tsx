import { TorrTorrentInfoStateUnion } from "../types";

export type StateTone = "downloading" | "seeding" | "paused" | "warning" | "error";

const stateDictionary: {
  [i in TorrTorrentInfoStateUnion]: {
    long: string;
    short: string;
    tone: StateTone;
  };
} = {
  error: {
    long: "An error occurred for this torrent",
    short: "Error",
    tone: "error",
  },
  missingFiles: {
    long: "Torrent data files are missing",
    short: "Files Missing",
    tone: "error",
  },
  uploading: {
    long: "Torrent is seeding and uploading data",
    short: "Seeding",
    tone: "seeding",
  },
  pausedUP: {
    long: "Torrent is paused and completed",
    short: "Completed",
    tone: "paused",
  },
  queuedUP: {
    long: "Queued for seeding",
    short: "Queued Seed",
    tone: "paused",
  },
  stalledUP: {
    long: "Seeding with no active peer connections",
    short: "Seeding (Idle)",
    tone: "seeding",
  },
  checkingUP: {
    long: "Finished downloading and verifying files",
    short: "Checking",
    tone: "warning",
  },
  forcedUP: {
    long: "Forced seeding (ignoring queue limits)",
    short: "Forced Seed",
    tone: "seeding",
  },
  allocating: {
    long: "Allocating disk space for download",
    short: "Allocating",
    tone: "warning",
  },
  downloading: {
    long: "Actively downloading data",
    short: "Downloading",
    tone: "downloading",
  },
  metaDL: {
    long: "Fetching torrent metadata from peers",
    short: "Metadata",
    tone: "warning",
  },
  pausedDL: {
    long: "Download is paused",
    short: "Paused",
    tone: "paused",
  },
  stoppedDL: {
    long: "Download is stopped",
    short: "Stopped",
    tone: "paused",
  },
  queuedDL: {
    long: "Queued for download",
    short: "Queued",
    tone: "paused",
  },
  stalledDL: {
    long: "Waiting for seed connections",
    short: "Stalled",
    tone: "warning",
  },
  checkingDL: {
    long: "Verifying downloaded files",
    short: "Checking",
    tone: "warning",
  },
  forcedDL: {
    long: "Forced downloading (ignoring queue limits)",
    short: "Forced DL",
    tone: "downloading",
  },
  checkingResumeData: {
    long: "Checking resume data on startup",
    short: "Checking Resume",
    tone: "warning",
  },
  moving: {
    long: "Moving torrent files to a new location",
    short: "Moving",
    tone: "warning",
  },
  stoppedUP: {
    long: "Stopped after completing download",
    short: "Completed",
    tone: "paused",
  },
  unknown: {
    long: "Unknown status",
    short: "Unknown",
    tone: "paused",
  },
};

export const isTorrentPausedState = (state: string) =>
  ["pausedDL", "pausedUP", "stoppedUP", "stoppedDL"].includes(state);

export const getStateColorScheme = (state: TorrTorrentInfoStateUnion): string => {
  const tone = stateDictionary[state]?.tone ?? "paused";
  if (tone === "downloading") return "blue";
  if (tone === "seeding") return "green";
  if (tone === "warning") return "orange";
  if (tone === "error") return "red";
  return "gray";
};

export default stateDictionary;
