"use client";
import { useReducedMotion } from "motion/react";
import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
export const useClientReady = () => useSyncExternalStore(subscribe, () => true, () => false);
export function useClientMotion() {
  const reduced = useReducedMotion();
  return useClientReady() && reduced === true;
}
