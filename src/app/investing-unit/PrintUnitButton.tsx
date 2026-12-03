"use client";

import { useEffect } from "react";
import { buttonClassName } from "@/components/ui/Action";

/**
 * Answer keys sit in closed <details> so the page can be projected to a
 * class without giving answers away. A printed copy is the teacher's, so
 * every key opens for printing (button or Cmd+P) and closes again after.
 * Without JavaScript the keys stay closed in print, and the page still works.
 */
export default function PrintUnitButton({ rootId }: { rootId: string }) {
  useEffect(() => {
    let opened: HTMLDetailsElement[] = [];
    const before = () => {
      const root = document.getElementById(rootId);
      if (!root) return;
      opened = Array.from(root.querySelectorAll<HTMLDetailsElement>("details:not([open])"));
      opened.forEach((d) => (d.open = true));
    };
    const after = () => {
      opened.forEach((d) => (d.open = false));
      opened = [];
    };
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    return () => {
      window.removeEventListener("beforeprint", before);
      window.removeEventListener("afterprint", after);
    };
  }, [rootId]);

  return (
    <button type="button" className={buttonClassName()} onClick={() => window.print()}>
      Print the teacher copy
    </button>
  );
}
