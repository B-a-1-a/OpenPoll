import { Identity } from "@semaphore-protocol/identity";
import { Group } from "@semaphore-protocol/group";
import { generateProof as semaphoreGenerateProof } from "@semaphore-protocol/proof";

const IDENTITY_STORAGE_KEY = "openpoll_identity";

/**
 * Generate a new Semaphore identity
 */
export function generateIdentity(): Identity {
  return new Identity();
}

/**
 * Save identity to localStorage
 */
export function saveIdentity(identity: Identity): void {
  if (typeof window === "undefined") return;
  
  const identityString = identity.toString();
  localStorage.setItem(IDENTITY_STORAGE_KEY, identityString);
}

/**
 * Load identity from localStorage
 */
export function loadIdentity(): Identity | null {
  if (typeof window === "undefined") return null;
  
  const identityString = localStorage.getItem(IDENTITY_STORAGE_KEY);
  if (!identityString) return null;
  
  try {
    return new Identity(identityString);
  } catch (error) {
    console.error("Failed to load identity:", error);
    return null;
  }
}

/**
 * Get or create identity (load from storage or generate new)
 */
export function getOrCreateIdentity(): Identity {
  const existing = loadIdentity();
  if (existing) return existing;
  
  const newIdentity = generateIdentity();
  saveIdentity(newIdentity);
  return newIdentity;
}

/**
 * Clear stored identity
 */
export function clearIdentity(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(IDENTITY_STORAGE_KEY);
}

/**
 * Generate a Semaphore proof for voting
 */
export async function generateVoteProof(
  identity: Identity,
  group: Group,
  vote: bigint,
  scope: bigint
): Promise<any> {
  try {
    const proof = await semaphoreGenerateProof(identity, group, vote, scope);
    return proof;
  } catch (error) {
    console.error("Failed to generate proof:", error);
    throw error;
  }
}

/**
 * Check if identity commitment is in group
 */
export function verifyMembership(
  identityCommitment: bigint,
  group: Group
): boolean {
  return group.members.includes(identityCommitment);
}

/**
 * Get identity commitment as string
 */
export function getIdentityCommitment(identity: Identity): bigint {
  return identity.commitment;
}

/**
 * Format identity commitment for display
 */
export function formatCommitment(commitment: bigint | string): string {
  const str = commitment.toString();
  if (str.length <= 10) return str;
  return `${str.slice(0, 6)}...${str.slice(-4)}`;
}

