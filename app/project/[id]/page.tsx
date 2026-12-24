"use client";

import { use } from "react";
import { Studio } from "@/components/launch/studio";
import { SiteHeader } from "@/components/launch/site-header";
import type { Id } from "@/convex/_generated/dataModel";

export default function ProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return (
    <div className="relative min-h-screen overflow-x-clip">
      <div
        className="glow-hero pointer-events-none absolute inset-x-0 top-0 h-[600px]"
        aria-hidden
      />
      <SiteHeader compact />
      <main className="relative mx-auto max-w-shell px-4 pb-20 pt-6 sm:px-6">
        <div className="shadow-frame rounded-[28px] bg-[#fbfaf6] p-3 sm:p-6 md:p-10">
          <Studio projectId={id as Id<"projects">} />
        </div>
      </main>
    </div>
  );
}
