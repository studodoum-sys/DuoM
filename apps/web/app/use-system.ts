"use client";

import { useSyncExternalStore } from "react";
import { systemOf, type System } from "@/lib/system";

const never = () => () => {};
// The visitor's own system; Linux until the browser has said so.
export const useSystem = () => useSyncExternalStore<System>(never, () => systemOf(navigator.userAgent), () => "linux");
