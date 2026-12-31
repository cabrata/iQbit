export const formatETA = (seconds?: number): string => {
  if (seconds === undefined || seconds === null || seconds < 0 || seconds >= 8640000) {
    return "";
  }
  const s = Math.floor(seconds);
  if (s === 0) return "";
  const days = Math.floor(s / 86400);
  const hours = Math.floor((s % 86400) / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;

  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${mins}m`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
};

export const CreateETAString = (dateOrSeconds: Date | number) => {
  if (typeof dateOrSeconds === "number") {
    return formatETA(dateOrSeconds);
  }
  return formatETA(Math.floor(dateOrSeconds.getTime() / 1000));
};

export const formatBytes = (bytes?: number, round = 1): string => {
  if (bytes === undefined || bytes === null || Number.isNaN(bytes) || bytes < 0) {
    return "Pending";
  }
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB", "PB"];
  const exp = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const val = bytes / Math.pow(1024, exp);
  return `${val.toFixed(exp === 0 ? 0 : round)} ${units[exp]}`;
};

export const formatSpeed = (bytesPerSec?: number): string => {
  if (!bytesPerSec || bytesPerSec <= 0) return "0 B/s";
  return `${formatBytes(bytesPerSec, 1)}/s`;
};
