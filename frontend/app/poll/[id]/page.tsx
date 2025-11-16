"use client";

import { useState, useEffect } from "react";
import { useReadContract, usePublicClient } from "wagmi";
import { useGetPollInfo, useGetResults } from "@/lib/contracts/hooks";
import { OpenPollABI } from "@/lib/contracts/abis";
import Navbar from "@/components/Navbar";
import VoteInterface from "@/components/VoteInterface";
import { formatDate, getPollStatus, calculatePercentage } from "@/lib/utils";

export default function PollPage({ params }: { params: { id: string } }) {
  const { id } = params;
  const pollAddress = id as `0x${string}`;
  const publicClient = usePublicClient();

  const { data: pollInfo, isLoading: infoLoading } = useGetPollInfo(pollAddress);
  const { data: results, isLoading: resultsLoading } = useGetResults(pollAddress);

  // Fetch all options
  const [options, setOptions] = useState<string[]>([]);
  const [isLoadingOptions, setIsLoadingOptions] = useState(false);

  useEffect(() => {
    async function fetchOptions() {
      if (!pollInfo || !publicClient) return;
      
      const optionsCount = Number(pollInfo[1]);
      setIsLoadingOptions(true);
      
      try {
        const optionPromises = Array.from({ length: optionsCount }, (_, i) =>
          publicClient.readContract({
            address: pollAddress,
            abi: OpenPollABI,
            functionName: "getOption",
            args: [BigInt(i)],
          })
        );
        
        const fetchedOptions = await Promise.all(optionPromises);
        setOptions(fetchedOptions as string[]);
      } catch (error) {
        console.error("Error fetching options:", error);
      } finally {
        setIsLoadingOptions(false);
      }
    }
    
    fetchOptions();
  }, [pollInfo, publicClient, pollAddress]);

  if (infoLoading || isLoadingOptions) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-slate-900">
        <Navbar />
        <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="bg-white dark:bg-slate-800 rounded-lg shadow-md p-8 animate-pulse">
            <div className="h-8 bg-gray-200 dark:bg-slate-700 rounded w-3/4 mb-4"></div>
            <div className="h-4 bg-gray-200 dark:bg-slate-700 rounded w-1/2 mb-8"></div>
            <div className="space-y-4">
              <div className="h-20 bg-gray-200 dark:bg-slate-700 rounded"></div>
              <div className="h-20 bg-gray-200 dark:bg-slate-700 rounded"></div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (!pollInfo) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-slate-900">
        <Navbar />
        <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-6">
            <p className="text-red-800 dark:text-red-200">Poll not found</p>
          </div>
        </main>
      </div>
    );
  }

  const [question, , startTime, endTime, totalVotes, state] = pollInfo;
  const status = getPollStatus(state, startTime, endTime);
  const isActive = status === "active";

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-900">
      <Navbar />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Poll Header */}
        <div className="bg-white dark:bg-slate-800 rounded-lg shadow-md p-8 mb-6">
          <div className="flex items-start justify-between mb-4">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex-1">
              {question}
            </h1>
            <span
              className={`ml-4 px-4 py-2 rounded-full text-sm font-medium uppercase ${
                status === "active"
                  ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                  : status === "upcoming"
                  ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                  : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
              }`}
            >
              {status}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div>
              <p className="text-gray-600 dark:text-gray-400">Start Time</p>
              <p className="font-medium text-gray-900 dark:text-white">
                {formatDate(startTime)}
              </p>
            </div>
            <div>
              <p className="text-gray-600 dark:text-gray-400">End Time</p>
              <p className="font-medium text-gray-900 dark:text-white">
                {formatDate(endTime)}
              </p>
            </div>
            <div>
              <p className="text-gray-600 dark:text-gray-400">Total Votes</p>
              <p className="font-medium text-gray-900 dark:text-white">
                {totalVotes.toString()}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Voting Interface */}
          <div className="bg-white dark:bg-slate-800 rounded-lg shadow-md p-6">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
              Cast Your Vote
            </h2>
            <VoteInterface
              pollAddress={pollAddress}
              options={options}
              isActive={isActive}
            />
          </div>

          {/* Results */}
          <div className="bg-white dark:bg-slate-800 rounded-lg shadow-md p-6">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
              Current Results
            </h2>

            {resultsLoading && (
              <div className="space-y-4">
                {[...Array(optionsCount)].map((_, i) => (
                  <div key={i} className="animate-pulse">
                    <div className="h-4 bg-gray-200 dark:bg-slate-700 rounded w-1/2 mb-2"></div>
                    <div className="h-8 bg-gray-200 dark:bg-slate-700 rounded"></div>
                  </div>
                ))}
              </div>
            )}

            {results && options.length > 0 && (
              <div className="space-y-4">
                {options.map((option, index) => {
                  const votes = results[index];
                  const percentage = calculatePercentage(votes, totalVotes);

                  return (
                    <div key={index}>
                      <div className="flex justify-between items-center mb-2">
                        <span className="font-medium text-gray-900 dark:text-white">
                          {option}
                        </span>
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          {votes.toString()} votes ({percentage}%)
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 dark:bg-slate-700 rounded-full h-8 overflow-hidden">
                        <div
                          className="bg-primary-600 h-full flex items-center justify-center text-white text-sm font-medium transition-all duration-500"
                          style={{ width: `${percentage}%` }}
                        >
                          {percentage > 10 && `${percentage}%`}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {totalVotes === 0n && (
              <p className="text-center text-gray-600 dark:text-gray-400 py-8">
                No votes cast yet. Be the first to vote!
              </p>
            )}
          </div>
        </div>

        {/* Info Box */}
        <div className="mt-6 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-6">
          <h3 className="font-medium text-blue-900 dark:text-blue-100 mb-2">
            How Anonymous Voting Works
          </h3>
          <ul className="text-sm text-blue-800 dark:text-blue-200 space-y-1">
            <li>• Your vote is protected by zero-knowledge proofs (Semaphore)</li>
            <li>• Your identity remains private - no one can link you to your vote</li>
            <li>• One person, one vote is enforced cryptographically</li>
            <li>• Results are publicly verifiable on the blockchain</li>
          </ul>
        </div>
      </main>
    </div>
  );
}

