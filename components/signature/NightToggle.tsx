"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { HEADER } from "@/lib/signature";

export default function NightToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const dark = mounted && resolvedTheme === "dark";
  return (
    <button type="button" className="s-link s-link-quiet" onClick={() => setTheme(dark ? "light" : "dark")}>
      {dark ? HEADER.toDay : HEADER.toNight}
    </button>
  );
}
