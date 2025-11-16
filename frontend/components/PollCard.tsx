"use client";

import Link from "next/link";
import { formatTimeRemaining, getPollStatus } from "@/lib/utils";
import { useGetPollInfo, useGetResults } from "@/lib/contracts/hooks";

interface PollCardProps {
  address: string;
}

export default function PollCard({ address }: PollCardProps) {
  const { data: pollInfo } = useGetPollInfo(address as `0x${string}`);
  const { data: results } = useGetResults(address as `0x${string}`);

  if (!pollInfo) {
    return (
      <div className="bg-white dark:bg-slate-800 rounded-lg shadow-md p-6 animate-pulse">
        <div className="h-6 bg-gray-200 dark:bg-slate-700 rounded w-3/4 mb-4"></div>
        <div className="h-4 bg-gray-200 dark:bg-slate-700 rounded w-1/2"></div>
      </div>
    );
  }

  const [question, optionsCount, startTime, endTime, totalVotes, state] = pollInfo;
  const status = getPollStatus(state, startTime, endTime);
  
  const statusColors = {
    upcoming: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
    active: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
    closed: "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200",
  };

  return (
    <Link href={`/poll/${address}`}>
      <div className="bg-white dark:bg-slate-800 rounded-lg shadow-md hover:shadow-lg transition-shadow p-6 cursor-pointer border border-gray-200 dark:border-slate-700">
        <div className="flex justify-between items-start mb-4">
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white line-clamp-2 flex-1">
            {question}
          </h3>
          <span
            className={`ml-4 px-3 py-1 rounded-full text-xs font-medium ${statusColors[status]} uppercase`}
          >
            {status}
          </span>
        </div>

        <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
          <div className="flex items-center justify-between">
            <span>{Number(optionsCount)} options</span>
            <span className="font-medium">{totalVotes.toString()} votes</span>
          </div>

          {status !== "closed" && (
            <div className="text-primary-600 dark:text-primary-400 font-medium">
              {formatTimeRemaining(endTime)}
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}

