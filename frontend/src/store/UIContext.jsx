import { createContext, useContext, useState, useCallback } from 'react';

const UIContext = createContext(null);
export const useUI = () => useContext(UIContext);

// createOpen: ticket dialog state. refreshKey: bump after any mutation so lists re-fetch.
export function UIProvider({ children }) {
  const [createOpen, setCreateOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const openCreate = useCallback(() => setCreateOpen(true), []);
  const closeCreate = useCallback(() => setCreateOpen(false), []);
  const bump = useCallback(() => setRefreshKey((k) => k + 1), []);
  return <UIContext.Provider value={{ createOpen, openCreate, closeCreate, refreshKey, bump }}>{children}</UIContext.Provider>;
}
