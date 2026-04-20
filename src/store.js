import { create } from 'zustand';

export const useModeStore = create((set) => ({
  currentMode: 'geographical',
  searchQuery: '',
  liveData: {
    disasters: [],
    conflicts: [],
    traffic: [],
    status: 'NOMINAL'
  },
  
  setMode: (mode) => set({ currentMode: mode }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  
  fetchLiveData: async () => {
    try {
      const res = await fetch('http://127.0.0.1:8000/api/live-status');
      if (res.ok) {
        const data = await res.json();
        set({ liveData: data });
      }
    } catch (e) {
      console.error("Live Data Engine Offline:", e);
    }
  }
}));
