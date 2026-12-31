import React from "react";
import {
  IoArrowDownCircleOutline,
  IoArrowDownOutline,
  IoArrowUpCircleOutline,
  IoArrowUpOutline,
  IoCopyOutline,
  IoDocumentTextOutline,
  IoDownloadOutline,
  IoFlashOutline,
  IoFolderOpenOutline,
  IoInformationCircleOutline,
  IoListOutline,
  IoMagnetOutline,
  IoPause,
  IoPencilOutline,
  IoPlay,
  IoPricetagsOutline,
  IoRefreshOutline,
  IoRemoveCircleOutline,
  IoRocketOutline,
  IoSettingsOutline,
  IoSpeedometerOutline,
  IoSyncOutline,
  IoTrashOutline,
} from "react-icons/io5";
import { TorrTorrentInfo } from "../types";
import { IosActionSheetOptions } from "../components/ios/IosActionSheet";
import { TorrClient } from "./TorrClient";

export interface TorrentItemActions {
  onInspect: (torrent: TorrTorrentInfo) => void;
  onRename: (torrent: TorrTorrentInfo) => void;
  onDelete: (torrent: TorrTorrentInfo, deleteFiles: boolean) => void;
  onChangeCategory: (torrent: TorrTorrentInfo) => void;
  onManageTags: (torrent: TorrTorrentInfo) => void;
  onMoveLocation: (torrent: TorrTorrentInfo) => void;
  onSetLimits: (torrent: TorrTorrentInfo) => void;
  onCopyMagnet: (torrent: TorrTorrentInfo) => void;
  onCopyHash: (torrent: TorrTorrentInfo) => void;
  onCopyName: (torrent: TorrTorrentInfo) => void;
  onExport: (torrent: TorrTorrentInfo) => void;
  onRunAction: (label: string, promise: Promise<any>) => void;
  onSync: () => void;
}

export function buildTorrentMenuOptions({
  torrent,
  hash,
  isPaused,
  actions,
}: {
  torrent: TorrTorrentInfo;
  hash: string;
  isPaused: boolean;
  actions: TorrentItemActions;
}): IosActionSheetOptions[] {
  return [
    {
      sectionTitle: "Transfer",
      label: isPaused ? "Resume Torrent" : "Pause Torrent",
      icon: isPaused ? <IoPlay size={15} /> : <IoPause size={15} />,
      onClick: () =>
        actions.onRunAction(
          isPaused ? "Torrent resumed" : "Torrent paused",
          isPaused ? TorrClient.resume(hash) : TorrClient.pause(hash)
        ),
    },
    {
      label: "Force Start",
      icon: <IoFlashOutline size={15} />,
      checked: Boolean(torrent.force_start),
      onClick: () =>
        actions.onRunAction(
          torrent.force_start ? "Force start disabled" : "Force start enabled",
          TorrClient.setForceStart(hash, !torrent.force_start)
        ),
    },
    {
      label: "Force Recheck",
      icon: <IoRefreshOutline size={15} />,
      onClick: () =>
        actions.onRunAction("Recheck started", TorrClient.recheck(hash)),
    },
    {
      label: "Force Reannounce",
      icon: <IoSyncOutline size={15} />,
      onClick: () =>
        actions.onRunAction("Trackers reannounced", TorrClient.reannounce(hash)),
    },
    {
      label: "Inspect Details",
      icon: <IoInformationCircleOutline size={15} />,
      onClick: () => actions.onInspect(torrent),
    },
    {
      dividerBefore: true,
      sectionTitle: "Queue Priority",
      label: "Move to Top",
      icon: <IoArrowUpCircleOutline size={15} />,
      onClick: () =>
        actions.onRunAction("Moved to top of queue", TorrClient.topPrio(hash)),
    },
    {
      label: "Move Up",
      icon: <IoArrowUpOutline size={15} />,
      onClick: () =>
        actions.onRunAction("Queue priority increased", TorrClient.increasePrio(hash)),
    },
    {
      label: "Move Down",
      icon: <IoArrowDownOutline size={15} />,
      onClick: () =>
        actions.onRunAction("Queue priority decreased", TorrClient.decreasePrio(hash)),
    },
    {
      label: "Move to Bottom",
      icon: <IoArrowDownCircleOutline size={15} />,
      onClick: () =>
        actions.onRunAction("Moved to bottom of queue", TorrClient.bottomPrio(hash)),
    },
    {
      dividerBefore: true,
      sectionTitle: "Manage",
      label: "Set Speed & Share Limits",
      icon: <IoSpeedometerOutline size={15} />,
      onClick: () => actions.onSetLimits(torrent),
    },
    {
      label: "Change Category",
      icon: <IoFolderOpenOutline size={15} />,
      onClick: () => actions.onChangeCategory(torrent),
    },
    {
      label: "Manage Tags",
      icon: <IoPricetagsOutline size={15} />,
      onClick: () => actions.onManageTags(torrent),
    },
    {
      label: "Rename Torrent",
      icon: <IoPencilOutline size={15} />,
      onClick: () => actions.onRename(torrent),
    },
    {
      label: "Move Location",
      icon: <IoFolderOpenOutline size={15} />,
      onClick: () => actions.onMoveLocation(torrent),
    },
    {
      dividerBefore: true,
      sectionTitle: "Options",
      label: "Auto Management (TMM)",
      icon: <IoSettingsOutline size={15} />,
      checked: Boolean(torrent.auto_tmm),
      onClick: () =>
        actions.onRunAction(
          torrent.auto_tmm ? "Auto management disabled" : "Auto management enabled",
          TorrClient.setAutoManagement(hash, !torrent.auto_tmm)
        ),
    },
    {
      label: "Sequential Download",
      icon: <IoListOutline size={15} />,
      checked: Boolean(torrent.seq_dl),
      onClick: () =>
        actions.onRunAction(
          "Sequential download toggled",
          TorrClient.toggleSequentialDownload(hash)
        ),
    },
    {
      label: "First & Last Piece First",
      icon: <IoDocumentTextOutline size={15} />,
      checked: Boolean(torrent.f_l_piece_prio),
      onClick: () =>
        actions.onRunAction(
          "First & last piece priority toggled",
          TorrClient.toggleFirstLastPiecePrio(hash)
        ),
    },
    {
      label: "Super Seeding",
      icon: <IoRocketOutline size={15} />,
      checked: Boolean(torrent.super_seeding),
      onClick: () =>
        actions.onRunAction(
          torrent.super_seeding ? "Super seeding disabled" : "Super seeding enabled",
          TorrClient.setSuperSeeding(hash, !torrent.super_seeding)
        ),
    },
    {
      dividerBefore: true,
      sectionTitle: "Copy & Export",
      label: "Copy Magnet URI",
      icon: <IoMagnetOutline size={15} />,
      onClick: () => actions.onCopyMagnet(torrent),
    },
    {
      label: "Copy Infohash",
      icon: <IoCopyOutline size={15} />,
      onClick: () => actions.onCopyHash(torrent),
    },
    {
      label: "Copy Name",
      icon: <IoCopyOutline size={15} />,
      onClick: () => actions.onCopyName(torrent),
    },
    {
      label: "Export .torrent",
      icon: <IoDownloadOutline size={15} />,
      onClick: () => actions.onExport(torrent),
    },
    {
      dividerBefore: true,
      label: "Remove Torrent Only",
      icon: <IoRemoveCircleOutline size={15} />,
      onClick: () => actions.onDelete(torrent, false),
    },
    {
      label: "Delete Torrent & Files",
      icon: <IoTrashOutline size={15} />,
      onClick: () => actions.onDelete(torrent, true),
      danger: true,
    },
  ];
}
