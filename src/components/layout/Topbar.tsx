"use client";

import { usePathname } from "next/navigation";
import { titleFor } from "@/config/nav";

export function TopbarTitle() {
  const pathname = usePathname();
  return <span className="text-on-brand truncate text-[15px] font-semibold">{titleFor(pathname)}</span>;
}
