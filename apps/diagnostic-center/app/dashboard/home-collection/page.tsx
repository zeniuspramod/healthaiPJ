"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function HomeCollectionPage() {
  const router = useRouter();

  useEffect(() => {
    // Redirect to operations tab
    router.replace("/dashboard/home-collection/operations");
  }, [router]);

  return null;
}
