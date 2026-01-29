import { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import {
  BreadcrumbSchema,
  breadcrumbConfigs,
} from "@/components/structured-data";

export const metadata: Metadata = pageMetadata.resources;

export default function ResourcesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <BreadcrumbSchema items={breadcrumbConfigs.resources} />
      {children}
    </>
  );
}
