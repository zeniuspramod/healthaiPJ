/**
 * @vitest-environment jsdom
 */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import PhlebotomistRoutePage from "@/app/phlebotomist/route/page";

// Mock fetch
global.fetch = vi.fn();

// Mock window.open
window.open = vi.fn();

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => {
      store[key] = value;
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    },
  };
})();

Object.defineProperty(window, "localStorage", {
  value: localStorageMock,
});

// Mock toast
vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
    info: vi.fn(),
  },
}));

describe("PhlebotomistRoutePage", () => {
  const mockAppointments = [
    {
      id: "apt-1",
      appointmentNumber: "APT-001",
      appointmentDate: "2025-01-28",
      appointmentTime: "09:00",
      patient: {
        id: "patient-1",
        firstName: "John",
        lastName: "Doe",
        phone: "+919876543210",
      },
      collectionAddress: "Flat 101, Green Park Apartments, MG Road, Sector 15",
      collectionPincode: "110001",
      collectionLandmark: "Near City Mall",
      homeCollectionSlot: {
        id: "slot-1",
        areaCode: "110001",
        areaName: "Sector 15",
        timeWindow: "09:00-11:00",
        routeId: "route-1",
        routeStatus: "planned",
      },
      labOrder: {
        id: "order-1",
        orderNumber: "ORD-001",
        barcodeNumber: null,
        status: "pending",
        items: [{ test: { name: "CBC" } }, { test: { name: "Blood Sugar" } }],
      },
      status: "scheduled",
    },
    {
      id: "apt-2",
      appointmentNumber: "APT-002",
      appointmentDate: "2025-01-28",
      appointmentTime: "09:30",
      patient: {
        id: "patient-2",
        firstName: "Jane",
        lastName: "Smith",
        phone: "+919876543211",
      },
      collectionAddress: "House 23, Sunshine Colony, Anna Nagar",
      collectionPincode: "110001",
      collectionLandmark: "Opposite Park",
      homeCollectionSlot: {
        id: "slot-1",
        areaCode: "110001",
        areaName: "Sector 15",
        timeWindow: "09:00-11:00",
        routeId: "route-1",
        routeStatus: "planned",
      },
      labOrder: {
        id: "order-2",
        orderNumber: "ORD-002",
        barcodeNumber: null,
        status: "pending",
        items: [{ test: { name: "Lipid Profile" } }],
      },
      status: "scheduled",
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    localStorageMock.clear();

    // Mock successful fetch by default
    (global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => ({
        appointments: mockAppointments,
        total: mockAppointments.length,
      }),
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe("Rendering", () => {
    it("should show loading state initially", () => {
      render(<PhlebotomistRoutePage />);
      expect(screen.getByText(/loading your route/i)).toBeInTheDocument();
    });

    it("should display appointments after loading", async () => {
      render(<PhlebotomistRoutePage />);

      await waitFor(() => {
        expect(screen.getByText("John Doe")).toBeInTheDocument();
        expect(screen.getByText("Jane Smith")).toBeInTheDocument();
      });
    });

    it('should show "No Collections Today" when no appointments', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          appointments: [],
          total: 0,
        }),
      });

      render(<PhlebotomistRoutePage />);

      await waitFor(() => {
        expect(screen.getByText(/no collections today/i)).toBeInTheDocument();
      });
    });

    it("should display route status badge", async () => {
      render(<PhlebotomistRoutePage />);

      await waitFor(() => {
        expect(screen.getByText("Planned")).toBeInTheDocument();
      });
    });

    it("should display appointment details correctly", async () => {
      render(<PhlebotomistRoutePage />);

      await waitFor(() => {
        // Patient name
        expect(screen.getByText("John Doe")).toBeInTheDocument();

        // Phone number
        expect(screen.getByText("+919876543210")).toBeInTheDocument();

        // Address
        expect(
          screen.getByText(/Flat 101, Green Park Apartments/i),
        ).toBeInTheDocument();

        // Landmark
        expect(screen.getByText(/Near City Mall/i)).toBeInTheDocument();

        // Pincode
        expect(screen.getByText(/110001/i)).toBeInTheDocument();

        // Time window
        expect(screen.getByText("09:00-11:00")).toBeInTheDocument();

        // Tests
        expect(screen.getByText("CBC")).toBeInTheDocument();
        expect(screen.getByText("Blood Sugar")).toBeInTheDocument();
      });
    });
  });

  describe("Mobile-First Design", () => {
    it("should have large touch-friendly buttons (min 44x44px)", async () => {
      render(<PhlebotomistRoutePage />);

      await waitFor(() => {
        const buttons = screen.getAllByRole("button");
        buttons.forEach((button) => {
          const styles = window.getComputedStyle(button);
          const height = parseInt(styles.height);
          // Check that buttons have sufficient height (h-12 = 48px in Tailwind)
          expect(height).toBeGreaterThanOrEqual(44);
        });
      });
    });

    it("should display appointments in sequence order", async () => {
      render(<PhlebotomistRoutePage />);

      await waitFor(() => {
        const appointments = screen.getAllByText(/#\d+/);
        expect(appointments[0]).toHaveTextContent("#1");
        expect(appointments[1]).toHaveTextContent("#2");
      });
    });
  });

  describe("Navigation", () => {
    it("should open Google Maps with correct address", async () => {
      render(<PhlebotomistRoutePage />);

      await waitFor(() => {
        const navigateButtons = screen.getAllByText(/navigate/i);
        fireEvent.click(navigateButtons[0]);
      });

      expect(window.open).toHaveBeenCalledWith(
        expect.stringContaining(
          "https://www.google.com/maps/dir/?api=1&destination=",
        ),
        "_blank",
      );
      expect(window.open).toHaveBeenCalledWith(
        expect.stringContaining("Flat%20101"),
        "_blank",
      );
    });
  });

  describe("Status Updates", () => {
    it('should show "Start Route" button when route is planned', async () => {
      render(<PhlebotomistRoutePage />);

      await waitFor(() => {
        expect(screen.getByText(/start route/i)).toBeInTheDocument();
      });
    });

    it('should show "Mark En Route" button for scheduled appointments when route is in progress', async () => {
      const inProgressAppointments = mockAppointments.map((apt) => ({
        ...apt,
        homeCollectionSlot: {
          ...apt.homeCollectionSlot,
          routeStatus: "in_progress",
        },
      }));

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          appointments: inProgressAppointments,
          total: inProgressAppointments.length,
        }),
      });

      render(<PhlebotomistRoutePage />);

      await waitFor(() => {
        expect(screen.getAllByText(/mark en route/i).length).toBeGreaterThan(0);
      });
    });

    it("should show barcode input when marking as collected", async () => {
      const inProgressAppointments = mockAppointments.map((apt) => ({
        ...apt,
        status: "en_route",
        homeCollectionSlot: {
          ...apt.homeCollectionSlot,
          routeStatus: "in_progress",
        },
      }));

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          appointments: inProgressAppointments,
          total: inProgressAppointments.length,
        }),
      });

      render(<PhlebotomistRoutePage />);

      await waitFor(() => {
        const collectButtons = screen.getAllByText(/mark collected/i);
        fireEvent.click(collectButtons[0]);
      });

      await waitFor(() => {
        expect(screen.getByText(/enter sample barcode/i)).toBeInTheDocument();
        expect(
          screen.getByPlaceholderText(/enter or scan barcode/i),
        ).toBeInTheDocument();
      });
    });

    it("should require barcode number for collection", async () => {
      const inProgressAppointments = mockAppointments.map((apt) => ({
        ...apt,
        status: "en_route",
        homeCollectionSlot: {
          ...apt.homeCollectionSlot,
          routeStatus: "in_progress",
        },
      }));

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          appointments: inProgressAppointments,
          total: inProgressAppointments.length,
        }),
      });

      render(<PhlebotomistRoutePage />);

      await waitFor(() => {
        const collectButtons = screen.getAllByText(/mark collected/i);
        fireEvent.click(collectButtons[0]);
      });

      await waitFor(() => {
        const confirmButton = screen.getByRole("button", { name: /confirm/i });
        expect(confirmButton).toBeDisabled();
      });
    });

    it("should enable confirm button when barcode is entered", async () => {
      const inProgressAppointments = mockAppointments.map((apt) => ({
        ...apt,
        status: "en_route",
        homeCollectionSlot: {
          ...apt.homeCollectionSlot,
          routeStatus: "in_progress",
        },
      }));

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          appointments: inProgressAppointments,
          total: inProgressAppointments.length,
        }),
      });

      render(<PhlebotomistRoutePage />);

      await waitFor(() => {
        const collectButtons = screen.getAllByText(/mark collected/i);
        fireEvent.click(collectButtons[0]);
      });

      await waitFor(() => {
        const barcodeInput = screen.getByPlaceholderText(
          /enter or scan barcode/i,
        );
        fireEvent.change(barcodeInput, { target: { value: "BC-12345" } });
      });

      await waitFor(() => {
        const confirmButton = screen.getByRole("button", { name: /confirm/i });
        expect(confirmButton).not.toBeDisabled();
      });
    });
  });

  describe("Offline Support", () => {
    it("should show offline indicator when offline", async () => {
      render(<PhlebotomistRoutePage />);

      await waitFor(() => {
        expect(screen.getByText("John Doe")).toBeInTheDocument();
      });

      // Simulate going offline
      fireEvent(window, new Event("offline"));

      await waitFor(() => {
        expect(
          screen.getByText(/offline - updates will sync when connected/i),
        ).toBeInTheDocument();
      });
    });

    it("should queue updates when offline", async () => {
      const inProgressAppointments = mockAppointments.map((apt) => ({
        ...apt,
        homeCollectionSlot: {
          ...apt.homeCollectionSlot,
          routeStatus: "in_progress",
        },
      }));

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          appointments: inProgressAppointments,
          total: inProgressAppointments.length,
        }),
      });

      render(<PhlebotomistRoutePage />);

      await waitFor(() => {
        expect(screen.getByText("John Doe")).toBeInTheDocument();
      });

      // Go offline
      fireEvent(window, new Event("offline"));

      await waitFor(() => {
        const enRouteButtons = screen.getAllByText(/mark en route/i);
        fireEvent.click(enRouteButtons[0]);
      });

      await waitFor(() => {
        expect(screen.getByText(/1 updates pending sync/i)).toBeInTheDocument();
      });

      // Check localStorage
      const queue = JSON.parse(
        localStorageMock.getItem("phlebotomist_offline_queue") || "[]",
      );
      expect(queue).toHaveLength(1);
      expect(queue[0].status).toBe("en_route");
    });

    it("should sync queued updates when coming online", async () => {
      // Pre-populate offline queue
      const queueItem = {
        id: "queue-1",
        appointmentId: "apt-1",
        status: "en_route",
        timestamp: Date.now(),
      };
      localStorageMock.setItem(
        "phlebotomist_offline_queue",
        JSON.stringify([queueItem]),
      );
      (global.fetch as any).mockResolvedValue({
        ok: true,
        json: async () => ({
          appointments: mockAppointments,
          total: mockAppointments.length,
        }),
      });

      render(<PhlebotomistRoutePage />);

      await waitFor(() => {
        expect(screen.getByText(/1 updates pending sync/i)).toBeInTheDocument();
      });

      // Simulate coming online
      fireEvent(window, new Event("online"));

      await waitFor(() => {
        // Should attempt to sync
        expect(global.fetch).toHaveBeenCalledWith(
          "/api/home-collection/status",
          expect.objectContaining({
            method: "PATCH",
          }),
        );
      });
    });
  });

  describe("Barcode Scanning", () => {
    it("should show camera scan button", async () => {
      const inProgressAppointments = mockAppointments.map((apt) => ({
        ...apt,
        status: "en_route",
        homeCollectionSlot: {
          ...apt.homeCollectionSlot,
          routeStatus: "in_progress",
        },
      }));

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          appointments: inProgressAppointments,
          total: inProgressAppointments.length,
        }),
      });

      render(<PhlebotomistRoutePage />);

      await waitFor(() => {
        const collectButtons = screen.getAllByText(/mark collected/i);
        fireEvent.click(collectButtons[0]);
      });

      await waitFor(() => {
        expect(screen.getByText(/scan with camera/i)).toBeInTheDocument();
      });
    });
  });

  describe("Error Handling", () => {
    it("should show error toast when fetch fails", async () => {
      (global.fetch as any).mockRejectedValueOnce(new Error("Network error"));

      const { toast } = await import("sonner");

      render(<PhlebotomistRoutePage />);

      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith(
          "Failed to fetch appointments",
        );
      });
    });

    it("should show error when status update fails", async () => {
      const inProgressAppointments = mockAppointments.map((apt) => ({
        ...apt,
        homeCollectionSlot: {
          ...apt.homeCollectionSlot,
          routeStatus: "in_progress",
        },
      }));

      (global.fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            appointments: inProgressAppointments,
            total: inProgressAppointments.length,
          }),
        })
        .mockResolvedValueOnce({
          ok: false,
          json: async () => ({ error: "Invalid state transition" }),
        });

      const { toast } = await import("sonner");

      render(<PhlebotomistRoutePage />);

      await waitFor(() => {
        const enRouteButtons = screen.getAllByText(/mark en route/i);
        fireEvent.click(enRouteButtons[0]);
      });

      await waitFor(() => {
        expect(toast.error).toHaveBeenCalled();
      });
    });
  });
});
