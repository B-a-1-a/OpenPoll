"use client";

import { useState, useEffect } from "react";
import { useAccount } from "wagmi";
import { Identity } from "@semaphore-protocol/identity";
import {
  getOrCreateIdentity,
  formatCommitment,
} from "@/lib/semaphore";
import { useJoinPoll, useCastVote, useGetGroupId } from "@/lib/contracts/hooks";
import { useAppStore } from "@/lib/store";
import { ethers } from "ethers";

interface VoteInterfaceProps {
  pollAddress: string;
  options: string[];
  isActive: boolean;
}

export default function VoteInterface({
  pollAddress,
  options,
  isActive,
}: VoteInterfaceProps) {
  const { isConnected } = useAccount();
  
  const [identity, setIdentity] = useState<Identity | null>(null);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isGeneratingProof, setIsGeneratingProof] = useState(false);
  
  const { data: groupId } = useGetGroupId(pollAddress as `0x${string}`);
  const { joinPoll, isPending: isJoining, isSuccess: joinSuccess } = useJoinPoll(
    pollAddress as `0x${string}`
  );
  const { castVote, isPending: isVoting, isSuccess: voteSuccess } = useCastVote(
    pollAddress as `0x${string}`
  );
  
  const { hasMembership, hasVoted, joinPoll: recordJoin, recordVote } = useAppStore();
  const isMember = hasMembership(pollAddress);
  const hasAlreadyVoted = hasVoted(pollAddress);

  // Load identity on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const id = getOrCreateIdentity();
      setIdentity(id);
    }
  }, []);

  // Record successful join
  useEffect(() => {
    if (joinSuccess) {
      recordJoin(pollAddress);
    }
  }, [joinSuccess, pollAddress, recordJoin]);

  // Record successful vote
  useEffect(() => {
    if (voteSuccess && selectedOption !== null) {
      recordVote(pollAddress, selectedOption);
    }
  }, [voteSuccess, selectedOption, pollAddress, recordVote]);

  const handleJoinPoll = async () => {
    if (!identity || !isConnected) return;

    try {
      await joinPoll(identity.commitment);
    } catch (error) {
      console.error("Error joining poll:", error);
      alert("Failed to join poll. Please try again.");
    }
  };

  const handleVote = async () => {
    if (!identity || selectedOption === null || !isConnected || !groupId) {
      return;
    }

    setIsGeneratingProof(true);

    try {
      // Generate nullifier from identity and poll
      // In MVP: use simple hash of identity commitment + groupId as nullifier
      const nullifier = BigInt(
        ethers.keccak256(
          ethers.AbiCoder.defaultAbiCoder().encode(
            ["uint256", "uint256"],
            [identity.commitment, groupId]
          )
        )
      );

      setIsGeneratingProof(false);

      // Cast vote with nullifier
      await castVote(
        BigInt(selectedOption),
        nullifier
      );
    } catch (error) {
      console.error("Error voting:", error);
      setIsGeneratingProof(false);
      alert("Failed to cast vote. Please try again.");
    }
  };

  if (!isActive) {
    return (
      <div className="bg-gray-100 dark:bg-slate-700 rounded-lg p-6 text-center">
        <p className="text-gray-600 dark:text-gray-400">
          This poll is not currently active
        </p>
      </div>
    );
  }

  if (!isConnected) {
    return (
      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-6 text-center">
        <p className="text-blue-800 dark:text-blue-200">
          Please connect your wallet to participate in this poll
        </p>
      </div>
    );
  }

  if (hasAlreadyVoted) {
    return (
      <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-6 text-center">
        <p className="text-green-800 dark:text-green-200 font-medium">
          ✓ You have already voted in this poll
        </p>
        <p className="text-green-600 dark:text-green-300 text-sm mt-2">
          Your vote has been recorded anonymously
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Identity Info */}
      {identity && (
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
          <p className="text-sm text-blue-800 dark:text-blue-200">
            <span className="font-medium">Your Identity:</span>{" "}
            {formatCommitment(identity.commitment)}
          </p>
          <p className="text-xs text-blue-600 dark:text-blue-300 mt-1">
            This identity is stored locally and allows you to vote anonymously
          </p>
        </div>
      )}

      {/* Join Poll */}
      {!isMember && (
        <div className="text-center">
          <p className="text-gray-600 dark:text-gray-400 mb-4">
            First, join the poll to become eligible to vote
          </p>
          <button
            onClick={handleJoinPoll}
            disabled={isJoining || !identity}
            className="px-6 py-3 bg-primary-600 hover:bg-primary-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-medium rounded-lg transition-colors"
          >
            {isJoining ? "Joining..." : "Join Poll"}
          </button>
        </div>
      )}

      {/* Vote Options */}
      {isMember && (
        <>
          <div className="space-y-3">
            <p className="font-medium text-gray-900 dark:text-white">
              Select your choice:
            </p>
            {options.map((option, index) => (
              <label
                key={index}
                className="flex items-center p-4 border-2 rounded-lg cursor-pointer transition-colors hover:border-primary-500"
                style={{
                  borderColor:
                    selectedOption === index
                      ? "rgb(37, 99, 235)"
                      : "rgb(229, 231, 235)",
                }}
              >
                <input
                  type="radio"
                  name="vote"
                  value={index}
                  checked={selectedOption === index}
                  onChange={() => setSelectedOption(index)}
                  className="w-4 h-4 text-primary-600"
                />
                <span className="ml-3 text-gray-900 dark:text-white">{option}</span>
              </label>
            ))}
          </div>

          <button
            onClick={handleVote}
            disabled={
              selectedOption === null || isVoting || isGeneratingProof || !identity
            }
            className="w-full px-6 py-3 bg-primary-600 hover:bg-primary-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-medium rounded-lg transition-colors"
          >
            {isGeneratingProof
              ? "Generating Proof..."
              : isVoting
              ? "Casting Vote..."
              : "Cast Vote"}
          </button>

          {(isGeneratingProof || isVoting) && (
            <p className="text-sm text-gray-600 dark:text-gray-400 text-center">
              This may take a moment. Processing your vote...
            </p>
          )}
        </>
      )}
    </div>
  );
}

