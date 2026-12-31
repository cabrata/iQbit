import axios from "axios";
import {
  TorrAddTorrentOptions,
  TorrCategories,
  TorrCreatorAddTaskParams,
  TorrCreatorTask,
  TorrLogEntry,
  TorrMainData,
  TorrPeerLogEntry,
  TorrPeersResponse,
  TorrPlugin,
  TorrPluginSearchResultResponse,
  TorrRssItemsTree,
  TorrRssRule,
  TorrSettings,
  TorrTorrentFile,
  TorrTorrentInfo,
  TorrTorrentProperties,
  TorrTorrentTracker,
} from "../types";

let serverAddress = new URL(".", window.location.href).href;

if (serverAddress.substring(serverAddress.length - 1) !== "/") {
  serverAddress = `${serverAddress}/`;
}

const baseURL = `${serverAddress}api/v2/`;

const APICall = axios.create({
  baseURL,
  withCredentials: true,
});

const toFormBody = (params: Record<string, string | number | boolean | undefined>) => {
  const sp = new URLSearchParams();
  Object.keys(params).forEach((key) => {
    const val = params[key];
    if (val !== undefined) {
      sp.append(key, String(val));
    }
  });
  return sp.toString();
};

const FORM_HEADERS = {
  "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
};

// Auto-detect qBittorrent v5 (start/stop) vs v4 (resume/pause) endpoints once
let useLegacyPauseResume: boolean | null = null;

async function postPauseOrResume(
  action: "start" | "stop",
  hashes: string
): Promise<any> {
  const modern = action === "start" ? "torrents/start" : "torrents/stop";
  const legacy = action === "start" ? "torrents/resume" : "torrents/pause";
  const body = toFormBody({ hashes });

  if (useLegacyPauseResume === true) {
    return await APICall.post(legacy, body, { headers: FORM_HEADERS });
  }

  try {
    const res = await APICall.post(modern, body, { headers: FORM_HEADERS });
    useLegacyPauseResume = false;
    return res;
  } catch (err: any) {
    if (err?.response?.status === 404) {
      useLegacyPauseResume = true;
      return await APICall.post(legacy, body, { headers: FORM_HEADERS });
    }
    throw err;
  }
}

export const TorrClient = {
  getVersion: async () => {
    return await APICall.get("/app/version");
  },

  getWebApiVersion: async (): Promise<string> => {
    const { data } = await APICall.get("/app/webapiVersion");
    return String(data);
  },

  login: async ({
    username,
    password,
  }: {
    username: string;
    password: string;
  }) => {
    return await APICall.post(
      "auth/login",
      toFormBody({ username, password }),
      { headers: FORM_HEADERS }
    );
  },

  logout: async () => {
    return await APICall.post("auth/logout");
  },

  getTorrents: async (
    sortKey = "added_on",
    reverse = true
  ): Promise<TorrTorrentInfo[]> => {
    const { data } = await APICall.get("torrents/info", {
      params: { sort: sortKey, reverse },
    });
    return data;
  },

  sync: async (rid: number): Promise<TorrMainData> => {
    const { data } = await APICall.get("sync/maindata", {
      params: { rid },
    });
    return data;
  },

  getTransferInfo: async () => {
    const { data } = await APICall.get("transfer/info");
    return data;
  },

  toggleSpeedLimitsMode: async () => {
    return await APICall.post("transfer/toggleSpeedLimitsMode");
  },

  setGlobalDownloadLimit: async (limitBytesPerSec: number) => {
    return await APICall.post(
      "transfer/setDownloadLimit",
      toFormBody({ limit: Math.max(0, Math.floor(limitBytesPerSec)) }),
      { headers: FORM_HEADERS }
    );
  },

  setGlobalUploadLimit: async (limitBytesPerSec: number) => {
    return await APICall.post(
      "transfer/setUploadLimit",
      toFormBody({ limit: Math.max(0, Math.floor(limitBytesPerSec)) }),
      { headers: FORM_HEADERS }
    );
  },

  banPeers: async (peers: string) => {
    return await APICall.post("transfer/banPeers", toFormBody({ peers }), {
      headers: FORM_HEADERS,
    });
  },

  resume: async (hashes = "") => postPauseOrResume("start", hashes),
  resumeAll: async () => postPauseOrResume("start", "all"),
  pause: async (hashes = "") => postPauseOrResume("stop", hashes),
  pauseAll: async () => postPauseOrResume("stop", "all"),

  remove: async (hashes = "", deleteFiles = true) => {
    return await APICall.post(
      "torrents/delete",
      toFormBody({ hashes, deleteFiles }),
      { headers: FORM_HEADERS }
    );
  },

  setForceStart: async (hashes: string, value: boolean) => {
    return await APICall.post(
      "torrents/setForceStart",
      toFormBody({ hashes, value }),
      { headers: FORM_HEADERS }
    );
  },

  recheck: async (hashes: string) => {
    return await APICall.post("torrents/recheck", toFormBody({ hashes }), {
      headers: FORM_HEADERS,
    });
  },

  reannounce: async (hashes: string) => {
    return await APICall.post("torrents/reannounce", toFormBody({ hashes }), {
      headers: FORM_HEADERS,
    });
  },

  setLocation: async (hashes: string, location: string) => {
    return await APICall.post(
      "torrents/setLocation",
      toFormBody({ hashes, location }),
      { headers: FORM_HEADERS }
    );
  },

  setDownloadLimit: async (hashes: string, limitBytesPerSec: number) => {
    return await APICall.post(
      "torrents/setDownloadLimit",
      toFormBody({ hashes, limit: Math.max(0, Math.floor(limitBytesPerSec)) }),
      { headers: FORM_HEADERS }
    );
  },

  setUploadLimit: async (hashes: string, limitBytesPerSec: number) => {
    return await APICall.post(
      "torrents/setUploadLimit",
      toFormBody({ hashes, limit: Math.max(0, Math.floor(limitBytesPerSec)) }),
      { headers: FORM_HEADERS }
    );
  },

  setShareLimits: async (
    hashes: string,
    ratioLimit: number,
    seedingTimeLimit: number,
    inactiveSeedingTimeLimit = -2
  ) => {
    return await APICall.post(
      "torrents/setShareLimits",
      toFormBody({
        hashes,
        ratioLimit,
        seedingTimeLimit,
        inactiveSeedingTimeLimit,
      }),
      { headers: FORM_HEADERS }
    );
  },

  setSuperSeeding: async (hashes: string, value: boolean) => {
    return await APICall.post(
      "torrents/setSuperSeeding",
      toFormBody({ hashes, value }),
      { headers: FORM_HEADERS }
    );
  },

  topPrio: async (hashes: string) =>
    APICall.post("torrents/topPrio", toFormBody({ hashes }), {
      headers: FORM_HEADERS,
    }),
  increasePrio: async (hashes: string) =>
    APICall.post("torrents/increasePrio", toFormBody({ hashes }), {
      headers: FORM_HEADERS,
    }),
  decreasePrio: async (hashes: string) =>
    APICall.post("torrents/decreasePrio", toFormBody({ hashes }), {
      headers: FORM_HEADERS,
    }),
  bottomPrio: async (hashes: string) =>
    APICall.post("torrents/bottomPrio", toFormBody({ hashes }), {
      headers: FORM_HEADERS,
    }),

  exportTorrent: async (hash: string): Promise<Blob> => {
    const { data } = await APICall.get("torrents/export", {
      params: { hash },
      responseType: "blob",
    });
    return data;
  },

  getTorrentProperties: async (hash: string): Promise<TorrTorrentProperties> => {
    const { data } = await APICall.get("torrents/properties", {
      params: { hash },
    });
    return data;
  },

  getTorrentFiles: async (hash: string): Promise<TorrTorrentFile[]> => {
    const { data } = await APICall.get("torrents/files", {
      params: { hash },
    });
    return data;
  },

  getTorrentPieceStates: async (hash: string): Promise<number[]> => {
    const { data } = await APICall.get("torrents/pieceStates", {
      params: { hash },
    });
    return Array.isArray(data) ? data : [];
  },

  getTorrentWebSeeds: async (hash: string): Promise<Array<{ url: string }>> => {
    const { data } = await APICall.get("torrents/webseeds", {
      params: { hash },
    });
    return Array.isArray(data) ? data : [];
  },

  renameFile: async (hash: string, oldPath: string, newPath: string) => {
    return await APICall.post(
      "torrents/renameFile",
      toFormBody({ hash, oldPath, newPath }),
      { headers: FORM_HEADERS }
    );
  },

  setFilePriority: async (
    hash: string,
    id: number | string,
    priority: 0 | 1 | 6 | 7
  ) => {
    return await APICall.post(
      "torrents/filePrio",
      toFormBody({ hash, id: String(id), priority }),
      { headers: FORM_HEADERS }
    );
  },

  getTorrentTrackers: async (hash: string): Promise<TorrTorrentTracker[]> => {
    const { data } = await APICall.get("torrents/trackers", {
      params: { hash },
    });
    return data;
  },

  addTrackers: async (hash: string, urls: string) => {
    return await APICall.post(
      "torrents/addTrackers",
      toFormBody({ hash, urls }),
      { headers: FORM_HEADERS }
    );
  },

  removeTrackers: async (hash: string, urls: string) => {
    return await APICall.post(
      "torrents/removeTrackers",
      toFormBody({ hash, urls }),
      { headers: FORM_HEADERS }
    );
  },

  editTracker: async (hash: string, origUrl: string, newUrl: string) => {
    return await APICall.post(
      "torrents/editTracker",
      toFormBody({ hash, origUrl, newUrl }),
      { headers: FORM_HEADERS }
    );
  },

  getTorrentPeers: async (
    hash: string,
    rid = 0
  ): Promise<TorrPeersResponse> => {
    const { data } = await APICall.get("sync/torrentPeers", {
      params: { hash, rid },
    });
    return data;
  },

  addPeers: async (hashes: string, peers: string) => {
    return await APICall.post(
      "torrents/addPeers",
      toFormBody({ hashes, peers }),
      { headers: FORM_HEADERS }
    );
  },

  addTorrent: async (
    uploadTypeOrOpts: "urls" | "torrents" | TorrAddTorrentOptions,
    file?: string | File,
    category = "",
    savePath = ""
  ) => {
    const formData = new FormData();

    if (typeof uploadTypeOrOpts === "string") {
      formData.append("category", category);
      if (savePath) formData.append("savepath", savePath);
      if (file !== undefined) formData.append(uploadTypeOrOpts, file);
    } else {
      const opts = uploadTypeOrOpts;
      if (opts.urls) formData.append("urls", opts.urls);
      if (opts.files && opts.files.length > 0) {
        opts.files.forEach((f) => formData.append("torrents", f));
      }
      if (opts.category !== undefined) formData.append("category", opts.category);
      if (opts.savepath) formData.append("savepath", opts.savepath);
      if (opts.tags) formData.append("tags", opts.tags);
      const isStopped = opts.stopped !== undefined ? opts.stopped : opts.paused;
      if (isStopped !== undefined) {
        formData.append("paused", String(isStopped));
        formData.append("stopped", String(isStopped));
      }
      if (opts.autoTMM !== undefined) {
        formData.append("autoTMM", String(opts.autoTMM));
      }
      if (opts.sequentialDownload !== undefined) {
        formData.append("sequentialDownload", String(opts.sequentialDownload));
      }
      if (opts.firstLastPiecePrio !== undefined) {
        formData.append("firstLastPiecePrio", String(opts.firstLastPiecePrio));
      }
      if (opts.skip_checking !== undefined) {
        formData.append("skip_checking", String(opts.skip_checking));
      }
      if (opts.contentLayout) {
        formData.append("contentLayout", opts.contentLayout);
      }
      if (opts.dlLimit !== undefined && opts.dlLimit > 0) {
        formData.append("dlLimit", String(Math.floor(opts.dlLimit)));
      }
      if (opts.upLimit !== undefined && opts.upLimit > 0) {
        formData.append("upLimit", String(Math.floor(opts.upLimit)));
      }
      if (opts.ratioLimit !== undefined) {
        formData.append("ratioLimit", String(opts.ratioLimit));
      }
      if (opts.seedingTimeLimit !== undefined) {
        formData.append("seedingTimeLimit", String(opts.seedingTimeLimit));
      }
      if (opts.rename) {
        formData.append("rename", opts.rename);
      }
    }

    const { data } = await APICall.post("torrents/add", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return data;
  },

  getSettings: async (): Promise<TorrSettings> => {
    const { data } = await APICall.get("app/preferences");
    return data;
  },

  updateSettings: async (settings: Partial<TorrSettings>) => {
    return await APICall.post(
      "app/setPreferences",
      toFormBody({ json: JSON.stringify(settings) }),
      { headers: FORM_HEADERS }
    );
  },

  getCategories: async (): Promise<TorrCategories> => {
    const { data } = await APICall.get("torrents/categories");
    return data;
  },

  addCategory: async (name: string, savePath: string) => {
    return await APICall.post(
      "torrents/createCategory",
      toFormBody({ category: name, savePath }),
      { headers: FORM_HEADERS }
    );
  },

  removeCategories: async (categories: string) => {
    return await APICall.post(
      "torrents/removeCategories",
      toFormBody({ categories }),
      { headers: FORM_HEADERS }
    );
  },

  saveCategory: async (category: string, savePath: string) => {
    return await APICall.post(
      "torrents/editCategory",
      toFormBody({ category, savePath }),
      { headers: FORM_HEADERS }
    );
  },

  setTorrentCategory: async (hashes = "", category = "") => {
    return await APICall.post(
      "torrents/setCategory",
      toFormBody({ hashes, category }),
      { headers: FORM_HEADERS }
    );
  },

  getTags: async (): Promise<string[]> => {
    const { data } = await APICall.get("torrents/tags");
    return data;
  },

  createTags: async (tags: string) => {
    return await APICall.post("torrents/createTags", toFormBody({ tags }), {
      headers: FORM_HEADERS,
    });
  },

  deleteTags: async (tags: string) => {
    return await APICall.post("torrents/deleteTags", toFormBody({ tags }), {
      headers: FORM_HEADERS,
    });
  },

  addTags: async (hashes: string, tags: string) => {
    return await APICall.post("torrents/addTags", toFormBody({ hashes, tags }), {
      headers: FORM_HEADERS,
    });
  },

  removeTags: async (hashes: string, tags: string) => {
    return await APICall.post(
      "torrents/removeTags",
      toFormBody({ hashes, tags }),
      { headers: FORM_HEADERS }
    );
  },

  renameTorrent: async (hash: string, name: string) => {
    return await APICall.post("torrents/rename", toFormBody({ hash, name }), {
      headers: FORM_HEADERS,
    });
  },

  setAutoManagement: async (hashes: string, enable: string | boolean) => {
    return await APICall.post(
      "torrents/setAutoManagement",
      toFormBody({ hashes, enable }),
      { headers: FORM_HEADERS }
    );
  },

  toggleSequentialDownload: async (hashes: string) => {
    return await APICall.post(
      "torrents/toggleSequentialDownload",
      toFormBody({ hashes }),
      { headers: FORM_HEADERS }
    );
  },

  toggleFirstLastPiecePrio: async (hashes: string) => {
    return await APICall.post(
      "torrents/toggleFirstLastPiecePrio",
      toFormBody({ hashes }),
      { headers: FORM_HEADERS }
    );
  },

  // Torrent Creator API (qBittorrent v5.0+ / WebAPI v2.10.4+)
  addTorrentCreatorTask: async (params: TorrCreatorAddTaskParams): Promise<{ taskID?: string }> => {
    const trackerLines = (params.trackers || "")
      .split(/\r?\n/)
      .map((line) => line.trim());
    while (trackerLines.length > 0 && trackerLines[0] === "") trackerLines.shift();
    while (trackerLines.length > 0 && trackerLines[trackerLines.length - 1] === "") trackerLines.pop();
    const trackersPipe = trackerLines.join("|");

    const urlSeedsPipe = (params.urlSeeds || "")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .join("|");

    const body = toFormBody({
      sourcePath: params.sourcePath,
      torrentFilePath: params.torrentFilePath || undefined,
      format: params.format || undefined,
      pieceSize:
        params.pieceSize !== undefined && params.pieceSize > 0
          ? params.pieceSize
          : undefined,
      private: params.private,
      startSeeding: params.startSeeding,
      optimizeAlignment: params.optimizeAlignment,
      ignoreDotfiles: params.ignoreDotfiles,
      comment: params.comment || undefined,
      source: params.source || undefined,
      trackers: trackersPipe || undefined,
      urlSeeds: urlSeedsPipe || undefined,
    });

    const { data } = await APICall.post("torrentcreator/addTask", body, {
      headers: FORM_HEADERS,
    });
    return data;
  },

  getTorrentCreatorStatus: async (taskID?: string): Promise<TorrCreatorTask[]> => {
    const { data } = await APICall.get("torrentcreator/status", {
      params: taskID ? { taskID } : undefined,
    });
    return Array.isArray(data) ? data : [];
  },

  downloadCreatedTorrent: async (taskID: string): Promise<Blob> => {
    const { data } = await APICall.get("torrentcreator/torrentFile", {
      params: { taskID },
      responseType: "blob",
    });
    return data;
  },

  deleteTorrentCreatorTask: async (taskID: string) => {
    return await APICall.post(
      "torrentcreator/deleteTask",
      toFormBody({ taskID }),
      { headers: FORM_HEADERS }
    );
  },

  // RSS API
  getRssItems: async (withData = true): Promise<TorrRssItemsTree> => {
    const { data } = await APICall.get("rss/items", {
      params: { withData },
    });
    return data;
  },

  addRssFeed: async (url: string, path = "") => {
    return await APICall.post(
      "rss/addFeed",
      toFormBody({ url, path }),
      { headers: FORM_HEADERS }
    );
  },

  addRssFolder: async (path: string) => {
    return await APICall.post("rss/addFolder", toFormBody({ path }), {
      headers: FORM_HEADERS,
    });
  },

  removeRssItem: async (path: string) => {
    return await APICall.post("rss/removeItem", toFormBody({ path }), {
      headers: FORM_HEADERS,
    });
  },

  refreshRssItem: async (itemPath = "") => {
    return await APICall.post(
      "rss/refreshItem",
      toFormBody({ itemPath }),
      { headers: FORM_HEADERS }
    );
  },

  markRssAsRead: async (itemPath: string, articleId?: string) => {
    return await APICall.post(
      "rss/markAsRead",
      toFormBody({ itemPath, articleId }),
      { headers: FORM_HEADERS }
    );
  },

  getRssRules: async (): Promise<{ [name: string]: TorrRssRule }> => {
    const { data } = await APICall.get("rss/rules");
    return data;
  },

  setRssRule: async (ruleName: string, ruleDef: Partial<TorrRssRule>) => {
    return await APICall.post(
      "rss/setRule",
      toFormBody({ ruleName, ruleDef: JSON.stringify(ruleDef) }),
      { headers: FORM_HEADERS }
    );
  },

  removeRssRule: async (ruleName: string) => {
    return await APICall.post("rss/removeRule", toFormBody({ ruleName }), {
      headers: FORM_HEADERS,
    });
  },

  // Log API
  getMainLog: async (opts?: {
    normal?: boolean;
    info?: boolean;
    warning?: boolean;
    critical?: boolean;
    last_known_id?: number;
  }): Promise<TorrLogEntry[]> => {
    const { data } = await APICall.get("log/main", {
      params: {
        normal: opts?.normal ?? true,
        info: opts?.info ?? true,
        warning: opts?.warning ?? true,
        critical: opts?.critical ?? true,
        last_known_id: opts?.last_known_id ?? -1,
      },
    });
    return Array.isArray(data) ? data : [];
  },

  getPeerLog: async (last_known_id = -1): Promise<TorrPeerLogEntry[]> => {
    const { data } = await APICall.get("log/peers", {
      params: { last_known_id },
    });
    return Array.isArray(data) ? data : [];
  },

  // Search Plugins API
  getInstalledPlugins: async (): Promise<TorrPlugin[]> => {
    const { data } = await APICall.get("search/plugins");
    return data;
  },

  togglePluginEnabled: async (name: string, enable: boolean) => {
    const { data } = await APICall.post(
      "search/enablePlugin",
      toFormBody({ names: name, enable }),
      { headers: FORM_HEADERS }
    );
    return data;
  },

  installPlugin: async (path: string) => {
    await APICall.post("search/installPlugin", toFormBody({ sources: path }), {
      headers: FORM_HEADERS,
    });
  },

  updatePlugins: async () => {
    await APICall.post("search/updatePlugins");
  },

  uninstallPlugin: async (name: string) => {
    const { data } = await APICall.post(
      "search/uninstallPlugin",
      toFormBody({ names: name }),
      { headers: FORM_HEADERS }
    );
    return data;
  },

  getResults: async (id: number): Promise<TorrPluginSearchResultResponse> => {
    const { data } = await APICall.get("search/results", { params: { id } });
    return data;
  },

  stopSearch: async (id: number): Promise<TorrPluginSearchResultResponse> => {
    const { data } = await APICall.post("search/stop", toFormBody({ id }), {
      headers: FORM_HEADERS,
    });
    return data;
  },

  deleteSearch: async (id: number) => {
    const { data } = await APICall.post("search/delete", toFormBody({ id }), {
      headers: FORM_HEADERS,
    });
    return data;
  },

  createSearch: async (query: string): Promise<{ id: number }> => {
    const { data } = await APICall.post(
      "search/start",
      toFormBody({ pattern: query, plugins: "enabled", category: "all" }),
      { headers: FORM_HEADERS }
    );
    return data;
  },
};
