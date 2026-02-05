"use client";

/**
 * Dashboard Layout
 *
 * Wraps all dashboard pages with navigation and theme components.
 * This is a client component because it uses the DashboardLayout component
 * which manages navigation state.
 *
 * User info is fetched from /api/auth/user which validates the session
 * and returns user details from the auth gateway.
 */

import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/navigation";
import { ThemeProvider } from "@/components/theme/theme-provider";

interface DashboardLayoutProps {
  children: React.ReactNode;
}

interface UserInfo {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  name: string;
  role: string;
  tenantId: string;
  tenantName: string | null;
}

export default function DashboardRootLayout({
  children,
}: DashboardLayoutProps) {
  const [userId, setUserId] = useState<string | undefined>(undefined);
  const [hospitalName, setHospitalName] = useState("Hospital");
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null);

  // Fetch user info on mount
  useEffect(() => {
    async function fetchData() {
      try {
        // Fetch user info from auth endpoint
        const userResponse = await fetch("/api/auth/user");
        if (userResponse.ok) {
          const userData = await userResponse.json();
          if (userData.user) {
            const user = userData.user;
            setUserId(user.id);
            setUserInfo(user);
            // Use tenant name from user session if available
            if (user.tenantName) {
              setHospitalName(user.tenantName);
            }
          }
        }

        // Also try to fetch hospital config for more detailed tenant info
        const configResponse = await fetch("/api/v1/hospital-config");
        if (configResponse.ok) {
          const configData = await configResponse.json();
          if (configData.success && configData.data?.tenantName) {
            setHospitalName(configData.data.tenantName);
          }
        }
      } catch (error) {
        // Silently fail - defaults will be used
        console.error("Failed to fetch data:", error);
      }
    }
    fetchData();
  }, []);

  // Build user object for module bar
  const moduleBarUser = userInfo
    ? {
        name: userInfo.name,
        firstName: userInfo.firstName,
        lastName: userInfo.lastName,
        email: userInfo.email,
        role: userInfo.role,
        initials: getInitials(
          userInfo.firstName,
          userInfo.lastName,
          userInfo.name,
        ),
      }
    : {
        name: "User",
        initials: "U",
      };

  return (
    <ThemeProvider userId={userId}>
      <DashboardLayout hospitalName={hospitalName} user={moduleBarUser}>
        {children}
      </DashboardLayout>
    </ThemeProvider>
  );
}

/**
 * Get initials from first name and last name
 */
function getInitials(
  firstName?: string,
  lastName?: string,
  fallbackName?: string,
): string {
  if (firstName && lastName) {
    return `${firstName[0]}${lastName[0]}`.toUpperCase();
  }
  if (firstName) {
    return firstName.substring(0, 2).toUpperCase();
  }
  if (fallbackName) {
    const parts = fallbackName.split(" ");
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return fallbackName.substring(0, 2).toUpperCase();
  }
  return "U";
}
