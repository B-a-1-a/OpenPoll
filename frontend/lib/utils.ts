export function formatDate(timestamp: bigint | number): string {
  const date = new Date(Number(timestamp) * 1000);
  return date.toLocaleDateString() + " " + date.toLocaleTimeString();
}

export function formatTimeRemaining(endTime: bigint): string {
  const now = Math.floor(Date.now() / 1000);
  const remaining = Number(endTime) - now;

  if (remaining <= 0) return "Ended";

  const days = Math.floor(remaining / 86400);
  const hours = Math.floor((remaining % 86400) / 3600);
  const minutes = Math.floor((remaining % 3600) / 60);

  if (days > 0) return `${days}d ${hours}h remaining`;
  if (hours > 0) return `${hours}h ${minutes}m remaining`;
  return `${minutes}m remaining`;
}

export function getPollStatus(
  state: number,
  startTime: bigint,
  endTime: bigint
): "upcoming" | "active" | "closed" {
  const now = Math.floor(Date.now() / 1000);

  if (state === 2) return "closed";
  if (Number(startTime) > now) return "upcoming";
  if (Number(endTime) < now) return "closed";
  return "active";
}

export function formatAddress(address: string): string {
  if (!address) return "";
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export function calculatePercentage(votes: bigint, total: bigint): number {
  if (total === 0n) return 0;
  return Math.round((Number(votes) / Number(total)) * 100);
}

