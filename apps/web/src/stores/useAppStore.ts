'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { FavouriteTrain, RecentSearchItem } from '@railgaadi/shared';

interface AppState {
  favourites: FavouriteTrain[];
  recentSearches: RecentSearchItem[];
  followMode: boolean;
  showRouteLayer: boolean;
  showStationsLayer: boolean;
  sidebarCollapsed: boolean;

  addFavourite: (train: Omit<FavouriteTrain, 'id' | 'createdAt'>) => void;
  removeFavourite: (trainNumber: string) => void;
  isFavourite: (trainNumber: string) => boolean;

  addRecentSearch: (item: Omit<RecentSearchItem, 'id' | 'searchedAt'>) => void;
  removeRecentSearch: (trainNumber: string) => void;
  clearRecentSearches: () => void;

  setFollowMode: (follow: boolean) => void;
  toggleRouteLayer: () => void;
  toggleStationsLayer: () => void;
  toggleSidebar: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      favourites: [],
      recentSearches: [],
      followMode: true,
      showRouteLayer: true,
      showStationsLayer: true,
      sidebarCollapsed: false,

      addFavourite: (train) =>
        set((state) => {
          if (state.favourites.some((f) => f.trainNumber === train.trainNumber)) {
            return state;
          }
          return {
            favourites: [
              {
                ...train,
                id: `fav-${train.trainNumber}`,
                createdAt: new Date().toISOString(),
              },
              ...state.favourites,
            ],
          };
        }),

      removeFavourite: (trainNumber) =>
        set((state) => ({
          favourites: state.favourites.filter((f) => f.trainNumber !== trainNumber),
        })),

      isFavourite: (trainNumber) =>
        get().favourites.some((f) => f.trainNumber === trainNumber),

      addRecentSearch: (item) =>
        set((state) => {
          const filtered = state.recentSearches.filter(
            (r) => r.trainNumber !== item.trainNumber,
          );
          const next: RecentSearchItem = {
            ...item,
            id: `recent-${item.trainNumber}-${Date.now()}`,
            searchedAt: new Date().toISOString(),
          };
          return {
            recentSearches: [next, ...filtered].slice(0, 8),
          };
        }),

      removeRecentSearch: (trainNumber) =>
        set((state) => ({
          recentSearches: state.recentSearches.filter((r) => r.trainNumber !== trainNumber),
        })),

      clearRecentSearches: () => set({ recentSearches: [] }),

      setFollowMode: (followMode) => set({ followMode }),
      toggleRouteLayer: () => set((state) => ({ showRouteLayer: !state.showRouteLayer })),
      toggleStationsLayer: () =>
        set((state) => ({ showStationsLayer: !state.showStationsLayer })),
      toggleSidebar: () =>
        set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
    }),
    {
      name: 'railgaadi-storage-v1',
      version: 2,
      partialize: (state) => ({
        favourites: state.favourites,
        recentSearches: state.recentSearches,
        sidebarCollapsed: state.sidebarCollapsed,
      }),
      migrate: (persistedState, version) => {
        const state = persistedState as Partial<
          Pick<AppState, 'favourites' | 'recentSearches' | 'sidebarCollapsed'>
        >;
        const favourites = state.favourites ?? [];
        return {
          favourites:
            version < 2
              ? favourites.filter(
                  (favourite) =>
                    !(
                      favourite.id === 'fav-12301' &&
                      favourite.trainNumber === '12301' &&
                      favourite.trainName === 'Howrah - New Delhi Rajdhani Express' &&
                      favourite.source === 'Howrah Junction' &&
                      favourite.destination === 'New Delhi'
                    ),
                )
              : favourites,
          recentSearches: state.recentSearches ?? [],
          sidebarCollapsed: state.sidebarCollapsed ?? false,
        };
      },
    },
  ),
);
