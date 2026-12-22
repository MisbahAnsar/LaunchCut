import { defineApp } from "convex/server";
import { v } from "convex/values";

const app = defineApp({
  env: {
    HEDRA_API_KEY: v.optional(v.string()),
    FIRECRAWL_API_KEY: v.optional(v.string()),
    HEDRA_WEBHOOK_SECRET: v.optional(v.string()),
  },
});

export default app;
