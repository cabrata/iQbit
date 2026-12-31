import React, {
  createContext,
  PropsWithChildren,
  useCallback,
  useContext,
  useRef,
  useState,
} from "react";
import { useDisclosure } from "@chakra-ui/react";
import { useMutation, useQuery } from "react-query";
import { TorrClient } from "../utils/TorrClient";
import {
  TorrCategories,
  TorrServerState,
  TorrTorrentInfo,
} from "../types";

export interface TransferStateContextValue {
  torrents: { [hash: string]: TorrTorrentInfo };
  serverState: Partial<TorrServerState>;
  categories: TorrCategories;
  tags: string[];
  isLoading: boolean;
  isError: boolean;
  errorMessage: string;
  connectionOk: boolean;
  refetchSync: () => void;
  toggleAltSpeed: () => void;
  isTogglingAltSpeed: boolean;
  resumeAll: () => void;
  pauseAll: () => void;
  addModalDisclosure: ReturnType<typeof useDisclosure>;
  openAddModalWithFiles: (files: File[]) => void;
  pendingDropFiles: File[];
  clearPendingDropFiles: () => void;
}

const TransferStateContext = createContext<TransferStateContextValue | null>(
  null
);

export const useTransferState = (): TransferStateContextValue => {
  const ctx = useContext(TransferStateContext);
  if (!ctx) {
    throw new Error("useTransferState must be used inside TransferStateProvider");
  }
  return ctx;
};

export const TransferStateProvider = ({ children }: PropsWithChildren<{}>) => {
  const ridRef = useRef(0);
  const [torrents, setTorrents] = useState<{ [hash: string]: TorrTorrentInfo }>(
    {}
  );
  const [serverState, setServerState] = useState<Partial<TorrServerState>>({});
  const [categories, setCategories] = useState<TorrCategories>({});
  const [tags, setTags] = useState<string[]>([]);
  const [connectionOk, setConnectionOk] = useState(true);
  const [pendingDropFiles, setPendingDropFiles] = useState<File[]>([]);

  const addModalDisclosure = useDisclosure();

  const { isLoading, isError, error, refetch } = useQuery(
    "maindataSync",
    () => TorrClient.sync(ridRef.current),
    {
      refetchInterval: 1500,
      refetchOnWindowFocus: false,
      retry: 1,
      onSuccess(data) {
        ridRef.current = data.rid ?? 0;
        setConnectionOk(true);

        if (data.full_update) {
          const nextTorrents: { [hash: string]: TorrTorrentInfo } = {};
          const incoming = data.torrents || {};
          Object.keys(incoming).forEach((hash) => {
            nextTorrents[hash] = {
              ...(incoming[hash] as TorrTorrentInfo),
              hash,
            };
          });
          setTorrents(nextTorrents);
          setCategories(data.categories || {});
          setTags(data.tags || []);
          setServerState(data.server_state || {});
          return;
        }

        // Atomic single merge for torrents delta + removals
        if (
          (data.torrents && Object.keys(data.torrents).length > 0) ||
          (data.torrents_removed && data.torrents_removed.length > 0)
        ) {
          setTorrents((curr) => {
            const next = { ...curr };
            if (data.torrents) {
              Object.keys(data.torrents).forEach((hash) => {
                next[hash] = {
                  ...(next[hash] || ({} as TorrTorrentInfo)),
                  ...data.torrents![hash],
                  hash,
                };
              });
            }
            if (data.torrents_removed) {
              for (let i = 0; i < data.torrents_removed.length; i++) {
                delete next[data.torrents_removed[i]];
              }
            }
            return next;
          });
        }

        if (
          (data.categories && Object.keys(data.categories).length > 0) ||
          (data.categories_removed && data.categories_removed.length > 0)
        ) {
          setCategories((curr) => {
            const next = { ...curr };
            if (data.categories) {
              Object.keys(data.categories).forEach((name) => {
                next[name] = {
                  ...(next[name] || { name, savePath: "" }),
                  ...data.categories![name],
                };
              });
            }
            if (data.categories_removed) {
              for (let i = 0; i < data.categories_removed.length; i++) {
                delete next[data.categories_removed[i]];
              }
            }
            return next;
          });
        }

        if (
          (data.tags && data.tags.length > 0) ||
          (data.tags_removed && data.tags_removed.length > 0)
        ) {
          setTags((curr) => {
            const set = new Set(curr);
            if (data.tags) {
              for (let i = 0; i < data.tags.length; i++) set.add(data.tags[i]);
            }
            if (data.tags_removed) {
              for (let i = 0; i < data.tags_removed.length; i++) {
                set.delete(data.tags_removed[i]);
              }
            }
            return Array.from(set).sort();
          });
        }

        if (data.server_state) {
          setServerState((curr) => ({ ...curr, ...data.server_state }));
        }
      },
      onError() {
        setConnectionOk(false);
        // Reset rid so next successful sync fetches a clean full snapshot
        ridRef.current = 0;
      },
    }
  );

  const refetchSync = useCallback(() => {
    ridRef.current = 0;
    refetch();
  }, [refetch]);

  const { mutate: toggleAltSpeed, isLoading: isTogglingAltSpeed } = useMutation(
    "toggleAltSpeed",
    TorrClient.toggleSpeedLimitsMode,
    {
      onSuccess: () => {
        setServerState((curr) => ({
          ...curr,
          use_alt_speed_limits: !curr.use_alt_speed_limits,
        }));
      },
    }
  );

  const { mutate: resumeAll } = useMutation("resumeAllTorrents", TorrClient.resumeAll, {
    onSuccess: () => { setTimeout(() => refetch(), 200); },
  });

  const { mutate: pauseAll } = useMutation("pauseAllTorrents", TorrClient.pauseAll, {
    onSuccess: () => { setTimeout(() => refetch(), 200); },
  });

  const openAddModalWithFiles = useCallback(
    (files: File[]) => {
      setPendingDropFiles(files);
      addModalDisclosure.onOpen();
    },
    [addModalDisclosure]
  );

  const clearPendingDropFiles = useCallback(() => {
    setPendingDropFiles([]);
  }, []);

  const errorMessage =
    (error as any)?.response?.status === 403
      ? "Session expired or unauthorized. Please sign in again."
      : (error as any)?.message || "Unable to reach qBittorrent server.";

  return (
    <TransferStateContext.Provider
      value={{
        torrents,
        serverState,
        categories,
        tags,
        isLoading,
        isError,
        errorMessage,
        connectionOk,
        refetchSync,
        toggleAltSpeed: () => toggleAltSpeed(),
        isTogglingAltSpeed,
        resumeAll: () => resumeAll(),
        pauseAll: () => pauseAll(),
        addModalDisclosure,
        openAddModalWithFiles,
        pendingDropFiles,
        clearPendingDropFiles,
      }}
    >
      {children}
    </TransferStateContext.Provider>
  );
};
