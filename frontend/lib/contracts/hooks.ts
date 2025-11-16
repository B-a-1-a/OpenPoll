"use client";

import { useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { OpenPollFactoryABI, OpenPollABI } from "./abis";
import { FACTORY_ADDRESS } from "./config";

export interface PollInfo {
  question: string;
  optionsCount: bigint;
  startTime: bigint;
  endTime: bigint;
  totalVotes: bigint;
  state: number;
}

export interface Poll {
  address: string;
  info?: PollInfo;
  options?: string[];
  results?: bigint[];
}

// Factory Hooks
export function useGetPolls() {
  return useReadContract({
    address: FACTORY_ADDRESS,
    abi: OpenPollFactoryABI,
    functionName: "getPolls",
  });
}

export function useGetPollsCount() {
  return useReadContract({
    address: FACTORY_ADDRESS,
    abi: OpenPollFactoryABI,
    functionName: "getPollsCount",
  });
}

export function useCreatePoll() {
  const { data: hash, writeContract, isPending, error } = useWriteContract();
  
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const createPoll = async (
    question: string,
    options: string[],
    startTime: bigint,
    endTime: bigint
  ) => {
    writeContract({
      address: FACTORY_ADDRESS,
      abi: OpenPollFactoryABI,
      functionName: "createPoll",
      args: [question, options, startTime, endTime],
    });
  };

  return {
    createPoll,
    hash,
    isPending,
    isConfirming,
    isSuccess,
    error,
  };
}

// Poll Hooks
export function useGetPollInfo(pollAddress: `0x${string}` | undefined) {
  return useReadContract({
    address: pollAddress,
    abi: OpenPollABI,
    functionName: "getPollInfo",
    query: {
      enabled: !!pollAddress,
    },
  });
}

export function useGetPollOptions(pollAddress: `0x${string}` | undefined) {
  const { data: optionsCount } = useReadContract({
    address: pollAddress,
    abi: OpenPollABI,
    functionName: "getOptionsCount",
    query: {
      enabled: !!pollAddress,
    },
  });

  // Fetch all options
  const optionQueries = Array.from(
    { length: Number(optionsCount || 0) },
    (_, i) => ({
      address: pollAddress,
      abi: OpenPollABI,
      functionName: "getOption" as const,
      args: [BigInt(i)],
    })
  );

  return {
    optionsCount,
    // Note: In a real app, you'd want to use useReadContracts to batch these
  };
}

export function useGetResults(pollAddress: `0x${string}` | undefined) {
  return useReadContract({
    address: pollAddress,
    abi: OpenPollABI,
    functionName: "getResults",
    query: {
      enabled: !!pollAddress,
      refetchInterval: 5000, // Refresh every 5 seconds
    },
  });
}

export function useGetGroupId(pollAddress: `0x${string}` | undefined) {
  return useReadContract({
    address: pollAddress,
    abi: OpenPollABI,
    functionName: "groupId",
    query: {
      enabled: !!pollAddress,
    },
  });
}

export function useJoinPoll(pollAddress: `0x${string}` | undefined) {
  const { data: hash, writeContract, isPending, error } = useWriteContract();
  
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const joinPoll = async (identityCommitment: bigint) => {
    if (!pollAddress) throw new Error("Poll address not provided");
    
    writeContract({
      address: pollAddress,
      abi: OpenPollABI,
      functionName: "joinPoll",
      args: [identityCommitment],
    });
  };

  return {
    joinPoll,
    hash,
    isPending,
    isConfirming,
    isSuccess,
    error,
  };
}

export function useCastVote(pollAddress: `0x${string}` | undefined) {
  const { data: hash, writeContract, isPending, error } = useWriteContract();
  
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const castVote = async (
    optionIndex: bigint,
    nullifier: bigint
  ) => {
    if (!pollAddress) throw new Error("Poll address not provided");
    
    writeContract({
      address: pollAddress,
      abi: OpenPollABI,
      functionName: "castVote",
      args: [optionIndex, nullifier],
    });
  };

  return {
    castVote,
    hash,
    isPending,
    isConfirming,
    isSuccess,
    error,
  };
}

export function useClosePoll(pollAddress: `0x${string}` | undefined) {
  const { data: hash, writeContract, isPending, error } = useWriteContract();
  
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const closePoll = async () => {
    if (!pollAddress) throw new Error("Poll address not provided");
    
    writeContract({
      address: pollAddress,
      abi: OpenPollABI,
      functionName: "closePoll",
    });
  };

  return {
    closePoll,
    hash,
    isPending,
    isConfirming,
    isSuccess,
    error,
  };
}

