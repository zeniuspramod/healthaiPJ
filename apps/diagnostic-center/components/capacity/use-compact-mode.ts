/**
 * useCompactMode Hook
 *
 * Purpose: Manage compact mode state with localStorage persistence
 *
 * Features:
 * - Persists compact mode preference to localStorage
 * - Restores preference on mount
 * - Provides toggle function
 */

"use client";

import { useState, useEffect } from "react";

const STORAGE_KEY = "homeCollectionView_compactMode";

/**
 * Hook to manage compact mode state with localStorage persistence
 *
 * @returns Object containing compactMode state and toggle function
 */
export function useCompactMode() {
  const [compactMode, setCompactMode] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);

  // Load compact mode preference from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored !== null) {
        setCompactMode(stored === "true");
      }
    } catch (error) {
      console.warn("Failed to load compact mode preference:", error);
    } finally {
      setIsInitialized(true);
    }
  }, []);

  // Save compact mode preference to localStorage when it changes
  useEffect(() => {
    if (!isInitialized) return;

    try {
      localStorage.setItem(STORAGE_KEY, String(compactMode));
    } catch (error) {
      console.warn("Failed to save compact mode preference:", error);
    }
  }, [compactMode, isInitialized]);

  /**
   * Toggle compact mode on/off
   */
  const toggleCompactMode = () => {
    setCompactMode((prev) => !prev);
  };

  return {
    compactMode,
    toggleCompactMode,
  };
}
