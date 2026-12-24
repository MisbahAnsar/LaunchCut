/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as firecrawl from "../firecrawl.js";
import type * as lib from "../lib.js";
import type * as models from "../models.js";
import type * as pipeline from "../pipeline.js";
import type * as projects from "../projects.js";
import type * as seed from "../seed.js";
import type * as storyboard from "../storyboard.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  firecrawl: typeof firecrawl;
  lib: typeof lib;
  models: typeof models;
  pipeline: typeof pipeline;
  projects: typeof projects;
  seed: typeof seed;
  storyboard: typeof storyboard;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
