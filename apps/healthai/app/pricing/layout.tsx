import { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import {
  BreadcrumbSchema,
  breadcrumbConfigs,
} from "@/components/structured-data";

export const metadata: Metadata = pageMetadata.pricing;

export default function PricingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <BreadcrumbSchema items={breadcrumbConfigs.pricing} />
      {children}
    </>
  );
}
