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
    <div className="relative min-h-screen overflow-x-clip bg-white">
      <SiteHeader compact />
      <main className="relative mx-auto max-w-shell px-6 pb-20 pt-6">
        <div className="rounded-[28px] border border-line bg-surface p-3 sm:p-6 md:p-10">
          <Studio projectId={id as Id<"projects">} />
        </div>
      </main>
    </div>
  );
}
