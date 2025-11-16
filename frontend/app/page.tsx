"use client";

import { useGetPolls } from "@/lib/contracts/hooks";
import PollCard from "@/components/PollCard";
import Navbar from "@/components/Navbar";
import Link from "next/link";

export default function Home() {
  const { data: polls, isLoading, error } = useGetPolls();

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-900">
      <Navbar />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
            OpenPoll
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-400 mb-8">
            Anonymous, verifiable polling powered by zero-knowledge proofs
          </p>
          <Link
            href="/create"
            className="inline-flex items-center px-6 py-3 bg-primary-600 hover:bg-primary-700 text-white font-medium rounded-lg transition-colors"
          >
            Create New Poll
          </Link>
        </div>

        <div className="mb-6">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            All Polls
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            Browse and vote on active polls
          </p>
        </div>

        {isLoading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(3)].map((_, i) => (
              <div
                key={i}
                className="bg-white dark:bg-slate-800 rounded-lg shadow-md p-6 animate-pulse"
              >
                <div className="h-6 bg-gray-200 dark:bg-slate-700 rounded w-3/4 mb-4"></div>
                <div className="h-4 bg-gray-200 dark:bg-slate-700 rounded w-1/2"></div>
              </div>
            ))}
          </div>
        )}

        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 text-red-800 dark:text-red-200">
            Error loading polls: {error.message}
          </div>
        )}

        {polls && polls.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-600 dark:text-gray-400 text-lg mb-4">
              No polls yet. Be the first to create one!
            </p>
            <Link
              href="/create"
              className="inline-flex items-center px-6 py-3 bg-primary-600 hover:bg-primary-700 text-white font-medium rounded-lg transition-colors"
            >
              Create Poll
            </Link>
          </div>
        )}

        {polls && polls.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {polls.map((pollAddress) => (
              <PollCard key={pollAddress} address={pollAddress} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

