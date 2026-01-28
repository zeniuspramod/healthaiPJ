/**
 * ViewModeSelector Component Tests
 *
 * Tests for the ViewModeSelector component including:
 * - Rendering all three view mode buttons
 * - Active state highlighting
 * - Click handlers
 * - Keyboard accessibility
 *
 * @vitest-environment jsdom
 */

import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ViewModeSelector } from "../view-mode-selector";

describe("ViewModeSelector", () => {
  it("renders all three view mode buttons", () => {
    const mockOnModeChange = vi.fn();

    render(
      <ViewModeSelector currentMode="list" onModeChange={mockOnModeChange} />,
    );

    // Check that all three buttons are rendered
    expect(screen.getByLabelText("List view")).toBeTruthy();
    expect(screen.getByLabelText("Grid view")).toBeTruthy();
    expect(screen.getByLabelText("Heat map view")).toBeTruthy();
  });

  it("highlights the active mode with default variant", () => {
    const mockOnModeChange = vi.fn();

    const { rerender } = render(
      <ViewModeSelector currentMode="list" onModeChange={mockOnModeChange} />,
    );

    // List button should be active (aria-pressed="true")
    expect(
      screen.getByLabelText("List view").getAttribute("aria-pressed"),
    ).toBe("true");
    expect(
      screen.getByLabelText("Grid view").getAttribute("aria-pressed"),
    ).toBe("false");
    expect(
      screen.getByLabelText("Heat map view").getAttribute("aria-pressed"),
    ).toBe("false");

    // Change to grid mode
    rerender(
      <ViewModeSelector currentMode="grid" onModeChange={mockOnModeChange} />,
    );

    // Grid button should now be active
    expect(
      screen.getByLabelText("List view").getAttribute("aria-pressed"),
    ).toBe("false");
    expect(
      screen.getByLabelText("Grid view").getAttribute("aria-pressed"),
    ).toBe("true");
    expect(
      screen.getByLabelText("Heat map view").getAttribute("aria-pressed"),
    ).toBe("false");
  });

  it("calls onModeChange when a button is clicked", () => {
    const mockOnModeChange = vi.fn();

    render(
      <ViewModeSelector currentMode="list" onModeChange={mockOnModeChange} />,
    );

    // Click grid button
    fireEvent.click(screen.getByLabelText("Grid view"));
    expect(mockOnModeChange).toHaveBeenCalledWith("grid");

    // Click heat map button
    fireEvent.click(screen.getByLabelText("Heat map view"));
    expect(mockOnModeChange).toHaveBeenCalledWith("heatmap");
  });

  it("supports keyboard navigation with Enter key", () => {
    const mockOnModeChange = vi.fn();

    render(
      <ViewModeSelector currentMode="list" onModeChange={mockOnModeChange} />,
    );

    const gridButton = screen.getByLabelText("Grid view");

    // Press Enter key
    fireEvent.keyDown(gridButton, { key: "Enter" });
    expect(mockOnModeChange).toHaveBeenCalledWith("grid");
  });

  it("supports keyboard navigation with Space key", () => {
    const mockOnModeChange = vi.fn();

    render(
      <ViewModeSelector currentMode="list" onModeChange={mockOnModeChange} />,
    );

    const heatmapButton = screen.getByLabelText("Heat map view");

    // Press Space key
    fireEvent.keyDown(heatmapButton, { key: " " });
    expect(mockOnModeChange).toHaveBeenCalledWith("heatmap");
  });

  it("has proper ARIA attributes for accessibility", () => {
    const mockOnModeChange = vi.fn();

    render(
      <ViewModeSelector currentMode="grid" onModeChange={mockOnModeChange} />,
    );

    // Check role and aria-label on container
    const container = screen.getByRole("group");
    expect(container.getAttribute("aria-label")).toBe("View mode selector");

    // Check aria-label on each button
    expect(screen.getByLabelText("List view")).toBeTruthy();
    expect(screen.getByLabelText("Grid view")).toBeTruthy();
    expect(screen.getByLabelText("Heat map view")).toBeTruthy();
  });

  it("does not call onModeChange for other keyboard keys", () => {
    const mockOnModeChange = vi.fn();

    render(
      <ViewModeSelector currentMode="list" onModeChange={mockOnModeChange} />,
    );

    const gridButton = screen.getByLabelText("Grid view");

    // Press other keys
    fireEvent.keyDown(gridButton, { key: "a" });
    fireEvent.keyDown(gridButton, { key: "Escape" });
    fireEvent.keyDown(gridButton, { key: "Tab" });

    // onModeChange should not be called
    expect(mockOnModeChange).not.toHaveBeenCalled();
  });
});
