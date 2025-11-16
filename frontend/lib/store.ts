import { create } from "zustand";
import { persist } from "zustand/middleware";

interface PollMembership {
  pollAddress: string;
  hasJoined: boolean;
  hasVoted: boolean;
  votedOption?: number;
  joinedAt?: number;
}

interface AppState {
  pollMemberships: Record<string, PollMembership>;
  joinPoll: (pollAddress: string) => void;
  recordVote: (pollAddress: string, optionIndex: number) => void;
  hasMembership: (pollAddress: string) => boolean;
  hasVoted: (pollAddress: string) => boolean;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      pollMemberships: {},
      
      joinPoll: (pollAddress: string) => {
        set((state) => ({
          pollMemberships: {
            ...state.pollMemberships,
            [pollAddress]: {
              pollAddress,
              hasJoined: true,
              hasVoted: false,
              joinedAt: Date.now(),
            },
          },
        }));
      },
      
      recordVote: (pollAddress: string, optionIndex: number) => {
        set((state) => ({
          pollMemberships: {
            ...state.pollMemberships,
            [pollAddress]: {
              ...(state.pollMemberships[pollAddress] || {
                pollAddress,
                hasJoined: true,
                joinedAt: Date.now(),
              }),
              hasVoted: true,
              votedOption: optionIndex,
            },
          },
        }));
      },
      
      hasMembership: (pollAddress: string) => {
        return get().pollMemberships[pollAddress]?.hasJoined || false;
      },
      
      hasVoted: (pollAddress: string) => {
        return get().pollMemberships[pollAddress]?.hasVoted || false;
      },
    }),
    {
      name: "openpoll-storage",
    }
  )
);

