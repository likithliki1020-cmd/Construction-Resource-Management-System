/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as alerts from "../alerts.js";
import type * as auth from "../auth.js";
import type * as clearAuth from "../clearAuth.js";
import type * as files from "../files.js";
import type * as http from "../http.js";
import type * as inventory from "../inventory.js";
import type * as invoices from "../invoices.js";
import type * as lib_helpers from "../lib/helpers.js";
import type * as lib_validators from "../lib/validators.js";
import type * as orders from "../orders.js";
import type * as projects from "../projects.js";
import type * as reports from "../reports.js";
import type * as suppliers from "../suppliers.js";
import type * as transactions from "../transactions.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  alerts: typeof alerts;
  auth: typeof auth;
  clearAuth: typeof clearAuth;
  files: typeof files;
  http: typeof http;
  inventory: typeof inventory;
  invoices: typeof invoices;
  "lib/helpers": typeof lib_helpers;
  "lib/validators": typeof lib_validators;
  orders: typeof orders;
  projects: typeof projects;
  reports: typeof reports;
  suppliers: typeof suppliers;
  transactions: typeof transactions;
  users: typeof users;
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
