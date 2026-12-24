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
    <div className="min-h-screen">
      <SiteHeader compact />
      <main className="mx-auto max-w-shell px-4 pb-20 pt-8 sm:px-6">
        <div className="shadow-lift mt-2 rounded-[26px] border border-black/[0.07] bg-[#fbf9f5] p-4 sm:p-6 md:p-10">
          <Studio projectId={id as Id<"projects">} />
        </div>
      </main>
    </div>
  );
}
