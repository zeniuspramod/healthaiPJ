"use client";

import { useRouter } from "next/navigation";
import { Button } from "@healthai/ui";
import { ArrowLeft, Menu } from "lucide-react";
import { useState } from "react";

export default function PhlebotomistLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [showMenu, setShowMenu] = useState(false);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Simple mobile header */}
      <header className="sticky top-0 z-50 bg-white border-b shadow-sm">
        <div className="flex items-center justify-between p-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.push("/dashboard")}
            className="lg:hidden"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>

          <h1 className="text-lg font-semibold">Phlebotomist</h1>

          <Button
            variant="ghost"
            size="icon"
            onClick={() => setShowMenu(!showMenu)}
            className="lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </Button>
        </div>

        {/* Simple dropdown menu for mobile */}
        {showMenu && (
          <div className="border-t bg-white">
            <nav className="p-2 space-y-1">
              <Button
                variant="ghost"
                className="w-full justify-start"
                onClick={() => {
                  router.push("/phlebotomist/route");
                  setShowMenu(false);
                }}
              >
                My Route
              </Button>
              <Button
                variant="ghost"
                className="w-full justify-start"
                onClick={() => {
                  router.push("/dashboard");
                  setShowMenu(false);
                }}
              >
                Dashboard
              </Button>
            </nav>
          </div>
        )}
      </header>

      {/* Main content */}
      <main>{children}</main>
    </div>
  );
}
