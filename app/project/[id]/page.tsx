"use client";

import Link from "next/link";
import { use } from "react";
import { Studio } from "@/components/launch/studio";
import type { Id } from "@/convex/_generated/dataModel";

export default function ProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return (
    <main className="mx-auto max-w-6xl px-5 py-8">
      <div className="mb-6 flex items-center justify-between">
        <Link href="/" className="text-sm text-muted-foreground">
          ← launchcut
        </Link>
        <p className="text-sm text-muted-foreground">reactive storyboard studio</p>
      </div>
      <Studio projectId={id as Id<"projects">} />
    </main>
  );
}
