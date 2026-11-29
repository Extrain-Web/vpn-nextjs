"use client";

import { useStore } from "@/context/store-context";

/** Site name from admin settings, with the last part highlighted (e.g. Nex<b>VPN</b>). */
export default function BrandName({ accentClass = "text-blue-600" }: { accentClass?: string }) {
  const { settings } = useStore();
  const name = (settings.siteName || "NexVPN").trim();

  let head = name;
  let tail = "";
  const vpnMatch = name.match(/^(.*?)(vpn)$/i);
  if (vpnMatch && vpnMatch[1]) {
    head = vpnMatch[1];
    tail = vpnMatch[2];
  } else if (name.includes(" ")) {
    const i = name.lastIndexOf(" ");
    head = name.slice(0, i + 1);
    tail = name.slice(i + 1);
  }

  return (
    <>
      {head}
      {tail && <span className={accentClass}>{tail}</span>}
    </>
  );
}
