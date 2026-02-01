"use client";

import { ThemeProvider } from "@/components/theme-provider";
import { SWRProvider } from "@/lib/swr-config";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <SWRProvider>{children}</SWRProvider>
    </ThemeProvider>
  );
}
