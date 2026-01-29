import { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata.activate;

export default function ActivateLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
