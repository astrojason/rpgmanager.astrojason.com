"use client";

import { useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

const STACK_ID = "toast-stack";
const subscribe = () => () => {};

/** The one corner every error and confirmation floats in, above the footer. */
function stack() {
  let node = document.getElementById(STACK_ID);
  if (!node) {
    node = document.createElement("div");
    node.id = STACK_ID;
    node.className = "fixed bottom-12 right-4 z-[1200] flex flex-col gap-2 w-[min(36rem,calc(100vw-2rem))] max-h-[60vh] overflow-y-auto";
    document.body.appendChild(node);
  }
  return node;
}

export default function Toast({ children }: { children: React.ReactNode }) {
  // There is no document to portal into while rendering on the server.
  const inBrowser = useSyncExternalStore(subscribe, () => true, () => false);
  if (!inBrowser) return null;
  // Events bubble through portals, so a click here must not reach a modal backdrop behind it.
  return createPortal(<div className="bg-grim-bg-2 shadow-lg" onClick={(e) => e.stopPropagation()}>{children}</div>, stack());
}
