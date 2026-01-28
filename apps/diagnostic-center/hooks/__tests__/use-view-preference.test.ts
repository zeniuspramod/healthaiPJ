/**
 * useViewPreference Hook Tests
 *
 * Tests for the useViewPreference custom hook including:
 * - Default view mode (list)
 * - Loading preference from localStorage
 * - Saving preference to localStorage
 * - Handling invalid data in localStorage
 * - Handling localStorage errors
 *
 * @vitest-environment jsdom
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useViewPreference } from "../use-view-preference";

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {};

  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => {
      store[key] = value.toString();
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    },
  };
})();

// Set up global localStorage mock
Object.defineProperty(global, "localStorage", {
  value: localStorageMock,
  writable: true,
});

describe("useViewPreference", () => {
  beforeEach(() => {
    // Clear localStorage before each test
    localStorageMock.clear();
    // Clear all mocks
    vi.clearAllMocks();
  });

  it("defaults to list view when no preference exists", () => {
    const { result } = renderHook(() => useViewPreference());

    const [viewMode] = result.current;
    expect(viewMode).toBe("list");
  });

  it("loads saved preference from localStorage on mount", () => {
    // Set up localStorage with a saved preference
    const savedPreference = {
      mode: "grid",
      lastUpdated: new Date().toISOString(),
    };
    localStorage.setItem(
      "homeCollectionView_preference",
      JSON.stringify(savedPreference),
    );

    const { result } = renderHook(() => useViewPreference());

    const [viewMode] = result.current;
    expect(viewMode).toBe("grid");
  });

  it("saves preference to localStorage when view mode changes", () => {
    const { result } = renderHook(() => useViewPreference());

    const [, setViewMode] = result.current;

    act(() => {
      setViewMode("heatmap");
    });

    const savedData = localStorage.getItem("homeCollectionView_preference");
    expect(savedData).toBeTruthy();

    const preference = JSON.parse(savedData!);
    expect(preference.mode).toBe("heatmap");
    expect(preference.lastUpdated).toBeTruthy();
  });

  it("updates view mode state when changed", () => {
    const { result } = renderHook(() => useViewPreference());

    act(() => {
      result.current[1]("grid");
    });

    expect(result.current[0]).toBe("grid");
  });

  it("handles invalid JSON in localStorage gracefully", () => {
    // Set invalid JSON in localStorage
    localStorage.setItem("homeCollectionView_preference", "invalid json");

    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const { result } = renderHook(() => useViewPreference());

    // Should fall back to default
    const [viewMode] = result.current;
    expect(viewMode).toBe("list");
    expect(consoleSpy).toHaveBeenCalled();

    consoleSpy.mockRestore();
  });

  it("handles invalid view mode in localStorage gracefully", () => {
    // Set invalid view mode in localStorage
    const invalidPreference = {
      mode: "invalid-mode",
      lastUpdated: new Date().toISOString(),
    };
    localStorage.setItem(
      "homeCollectionView_preference",
      JSON.stringify(invalidPreference),
    );

    const consoleSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    const { result } = renderHook(() => useViewPreference());

    // Should fall back to default
    const [viewMode] = result.current;
    expect(viewMode).toBe("list");
    expect(consoleSpy).toHaveBeenCalledWith(
      expect.stringContaining("Invalid view mode in localStorage"),
    );

    consoleSpy.mockRestore();
  });

  it("handles localStorage.setItem errors gracefully", () => {
    const { result } = renderHook(() => useViewPreference());

    // Mock localStorage.setItem to throw an error
    const setItemSpy = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("QuotaExceededError");
      });
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    act(() => {
      result.current[1]("grid");
    });

    // View mode should still update in state
    expect(result.current[0]).toBe("grid");
    // Error should be logged
    expect(consoleSpy).toHaveBeenCalled();

    setItemSpy.mockRestore();
    consoleSpy.mockRestore();
  });

  it("handles localStorage.getItem errors gracefully", () => {
    // Mock localStorage.getItem to throw an error
    const getItemSpy = vi
      .spyOn(Storage.prototype, "getItem")
      .mockImplementation(() => {
        throw new Error("SecurityError");
      });
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const { result } = renderHook(() => useViewPreference());

    // Should fall back to default
    const [viewMode] = result.current;
    expect(viewMode).toBe("list");
    expect(consoleSpy).toHaveBeenCalled();

    getItemSpy.mockRestore();
    consoleSpy.mockRestore();
  });

  it("persists multiple view mode changes", () => {
    const { result } = renderHook(() => useViewPreference());

    // Change to grid
    act(() => {
      result.current[1]("grid");
    });
    expect(result.current[0]).toBe("grid");

    // Change to heatmap
    act(() => {
      result.current[1]("heatmap");
    });
    expect(result.current[0]).toBe("heatmap");

    // Change back to list
    act(() => {
      result.current[1]("list");
    });
    expect(result.current[0]).toBe("list");

    // Verify final state in localStorage
    const savedData = localStorage.getItem("homeCollectionView_preference");
    const preference = JSON.parse(savedData!);
    expect(preference.mode).toBe("list");
  });

  it("includes timestamp in saved preference", () => {
    const { result } = renderHook(() => useViewPreference());

    const beforeTime = new Date().toISOString();

    act(() => {
      result.current[1]("grid");
    });

    const afterTime = new Date().toISOString();

    const savedData = localStorage.getItem("homeCollectionView_preference");
    const preference = JSON.parse(savedData!);

    expect(preference.lastUpdated).toBeTruthy();
    expect(preference.lastUpdated >= beforeTime).toBe(true);
    expect(preference.lastUpdated <= afterTime).toBe(true);
  });
});
