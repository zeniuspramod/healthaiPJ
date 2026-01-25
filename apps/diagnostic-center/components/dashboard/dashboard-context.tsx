/**
 * Dashboard Context Provider
 * Manages global dashboard state including role, real-time updates, and queue data
 */

"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from "react";
import { useSocket } from "@/components/providers/socket-provider";

interface DashboardContextType {
  role: string | null;
  tenantId: string | null;
  tenantName: string;
  user: any | null;
  activeQueue: any[];
  refreshQueue: () => void;
  refreshAppointments: () => void;
  isLoading: boolean;
}

const DashboardContext = createContext<DashboardContextType | undefined>(
  undefined,
);

export function DashboardProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<any>(null);
  const [activeQueue, setActiveQueue] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [tenantName, setTenantName] = useState<string>("");

  const role = user?.role || null;
  const tenantId = user?.tenantId || null;

  // Function to trigger appointment refresh via custom event
  const refreshAppointments = useCallback(() => {
    console.log("[Dashboard] Triggering appointment refresh via custom event");
    window.dispatchEvent(new CustomEvent("refreshAppointments"));
  }, []);

  // Fetch user info
  useEffect(() => {
    fetch("/api/auth/user")
      .then((res) => res.json())
      .then((data) => {
        if (data.user) {
          setUser(data.user);
          setTenantName(data.user.tenantName || "");
        }
      })
      .catch((error) => console.error("Failed to fetch user:", error));
  }, []);

  const refreshData = useCallback(async () => {
    if (!tenantId) return;

    console.log("[Dashboard] Refreshing queue data for tenant:", tenantId);

    try {
      // Fetch Queue
      const qRes = await fetch("/api/queue/active");
      if (qRes.ok) {
        const data = await qRes.json();
        console.log("[Dashboard] Fetched queue data:", data.queue);
        setActiveQueue(data.queue || []);
      } else {
        console.error("[Dashboard] Failed to fetch queue:", qRes.status);
      }
    } catch (error) {
      console.error("Failed to fetch dashboard data:", error);
    } finally {
      setIsLoading(false);
    }
  }, [tenantId]);

  // Initial data fetch
  useEffect(() => {
    refreshData();
  }, [tenantId, refreshData]);

  // Socket.IO real-time updates - using direct socket connection like imaging queue
  const { socket, connected } = useSocket();

  useEffect(() => {
    console.log(
      "[Dashboard] useEffect triggered - socket:",
      socket ? "EXISTS" : "NULL",
      "connected:",
      connected,
      "tenantId:",
      tenantId ? "EXISTS" : "NULL",
    );

    if (!socket || !connected || !tenantId) {
      console.log(
        "[Dashboard] Socket not ready - socket:",
        !!socket,
        "connected:",
        connected,
        "tenantId:",
        !!tenantId,
      );
      return;
    }

    console.log(
      "[Dashboard] ✅ ALL CONDITIONS MET - Setting up Socket.IO event listeners for tenant:",
      tenantId,
    );

    const handleQueueUpdate = (data: any) => {
      console.log("[Dashboard] Queue updated event received:", data);
      refreshData();
    };

    const handleQueueItemAdded = (data: any) => {
      console.log("[Dashboard] Queue item added:", data);
      refreshData();
    };

    const handleQueueItemUpdated = (data: any) => {
      console.log("[Dashboard] Queue item updated:", data);
      refreshData();
    };

    const handleQueueItemRemoved = (data: any) => {
      console.log("[Dashboard] Queue item removed:", data);
      refreshData();
    };

    const handleLabResultVerified = (data: any) => {
      console.log("[Dashboard] Lab result verified:", data);
      refreshData(); // Refresh queue when result is verified
    };

    const handleLabResultReleased = (data: any) => {
      console.log("[Dashboard] Lab result released:", data);
      refreshData(); // Refresh queue when result is released
    };

    const handleAppointmentCreated = (data: any) => {
      console.log("[Dashboard] Appointment created:", data);
      refreshAppointments(); // Refresh appointments widget
    };

    const handleAppointmentCheckedIn = (data: any) => {
      console.log("[Dashboard] Appointment checked in:", data);
      refreshAppointments(); // Refresh appointments widget
      refreshData(); // Also refresh queue
    };

    const handleAppointmentRescheduled = (data: any) => {
      console.log("[Dashboard] Appointment rescheduled:", data);
      refreshAppointments(); // Refresh appointments widget
    };

    const handleAppointmentCancelled = (data: any) => {
      console.log("[Dashboard] Appointment cancelled:", data);
      refreshAppointments(); // Refresh appointments widget
    };

    // Listen for events
    socket.on("queue:updated", handleQueueUpdate);
    socket.on("queue:item:added", handleQueueItemAdded);
    socket.on("queue:item:updated", handleQueueItemUpdated);
    socket.on("queue:item:removed", handleQueueItemRemoved);
    socket.on("lab-result:verified", handleLabResultVerified);
    socket.on("lab-result:released", handleLabResultReleased);
    socket.on("appointment:created", handleAppointmentCreated);
    socket.on("appointment:checked-in", handleAppointmentCheckedIn);
    socket.on("appointment:rescheduled", handleAppointmentRescheduled);
    socket.on("appointment:cancelled", handleAppointmentCancelled);

    console.log(
      "[Dashboard] Socket.IO event listeners registered successfully",
    );

    return () => {
      console.log("[Dashboard] Cleaning up Socket.IO event listeners");
      socket.off("queue:updated", handleQueueUpdate);
      socket.off("queue:item:added", handleQueueItemAdded);
      socket.off("queue:item:updated", handleQueueItemUpdated);
      socket.off("queue:item:removed", handleQueueItemRemoved);
      socket.off("lab-result:verified", handleLabResultVerified);
      socket.off("lab-result:released", handleLabResultReleased);
      socket.off("appointment:created", handleAppointmentCreated);
      socket.off("appointment:checked-in", handleAppointmentCheckedIn);
      socket.off("appointment:rescheduled", handleAppointmentRescheduled);
      socket.off("appointment:cancelled", handleAppointmentCancelled);
    };
  }, [socket, connected, tenantId, refreshData, refreshAppointments]); // Include all dependencies

  return (
    <DashboardContext.Provider
      value={{
        role,
        tenantId,
        tenantName,
        user,
        activeQueue,
        refreshQueue: refreshData,
        refreshAppointments,
        isLoading,
      }}
    >
      {children}
    </DashboardContext.Provider>
  );
}

export function useDashboard() {
  const context = useContext(DashboardContext);
  if (context === undefined) {
    throw new Error("useDashboard must be used within a DashboardProvider");
  }
  return context;
}
