"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";

export function ScrollableTable({ label, className = "data-table-wrap tool-table", children }: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  const region = useRef<HTMLDivElement>(null);
  const hint = useId();
  const [overflow, setOverflow] = useState(false);

  useEffect(() => {
    const element = region.current!;
    const observer = new ResizeObserver(() => {
      setOverflow(element.scrollWidth > element.clientWidth);
    });
    observer.observe(element);
    observer.observe(element.querySelector("table")!);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      {overflow && <p className="table-hint" id={hint}>↔ Scroll sideways to see all columns</p>}
      <div ref={region} className={className} tabIndex={overflow ? 0 : undefined}
        role="region" aria-label={label} aria-describedby={overflow ? hint : undefined}
        onKeyDown={(event) => {
          if (!overflow || event.target !== event.currentTarget || event.ctrlKey || event.metaKey) return;
          if (event.key !== "Home" && event.key !== "End") return;
          event.preventDefault();
          event.currentTarget.scrollLeft = event.key === "Home" ? 0 : event.currentTarget.scrollWidth;
        }}
      >
        {children}
      </div>
    </>
  );
}
