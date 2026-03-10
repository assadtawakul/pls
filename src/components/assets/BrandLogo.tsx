import { useState } from "react";
import { cn } from "@/lib/utils";

// Common brand-to-domain mappings
const brandDomainMap: Record<string, string> = {
  apple: "apple.com",
  dell: "dell.com",
  hp: "hp.com",
  lenovo: "lenovo.com",
  asus: "asus.com",
  acer: "acer.com",
  microsoft: "microsoft.com",
  samsung: "samsung.com",
  sony: "sony.com",
  lg: "lg.com",
  google: "google.com",
  logitech: "logitech.com",
  corsair: "corsair.com",
  razer: "razer.com",
  bose: "bose.com",
  jabra: "jabra.com",
  sennheiser: "sennheiser.com",
  canon: "canon.com",
  epson: "epson.com",
  brother: "brother.com",
  "hewlett-packard": "hp.com",
  "hewlett packard": "hp.com",
  intel: "intel.com",
  amd: "amd.com",
  nvidia: "nvidia.com",
  cisco: "cisco.com",
  netgear: "netgear.com",
  tplink: "tp-link.com",
  "tp-link": "tp-link.com",
  linksys: "linksys.com",
  western: "westerndigital.com",
  "western digital": "westerndigital.com",
  wd: "westerndigital.com",
  seagate: "seagate.com",
  sandisk: "sandisk.com",
  kingston: "kingston.com",
  crucial: "crucial.com",
  benq: "benq.com",
  philips: "philips.com",
  anker: "anker.com",
  belkin: "belkin.com",
  jbl: "jbl.com",
  plantronics: "plantronics.com",
  poly: "poly.com",
  steelcase: "steelcase.com",
  herman: "hermanmiller.com",
  "herman miller": "hermanmiller.com",
  ikea: "ikea.com",
  xiaomi: "xiaomi.com",
  oneplus: "oneplus.com",
  huawei: "huawei.com",
  motorola: "motorola.com",
  nokia: "nokia.com",
  panasonic: "panasonic.com",
  toshiba: "toshiba.com",
  fujitsu: "fujitsu.com",
  dyson: "dyson.com",
  gopro: "gopro.com",
  dji: "dji.com",
  garmin: "garmin.com",
  fitbit: "fitbit.com",
  oculus: "meta.com",
  meta: "meta.com",
  msi: "msi.com",
  gigabyte: "gigabyte.com",
};

function getBrandDomain(brand: string): string {
  const lower = brand.toLowerCase().trim();
  if (brandDomainMap[lower]) return brandDomainMap[lower];
  // Try the brand name as-is as a domain
  return `${lower.replace(/\s+/g, "")}.com`;
}

function getInitialColor(brand: string): string {
  const colors = [
    "bg-blue-500", "bg-emerald-500", "bg-violet-500", "bg-amber-500",
    "bg-rose-500", "bg-cyan-500", "bg-indigo-500", "bg-orange-500",
  ];
  const hash = brand.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0);
  return colors[hash % colors.length];
}

interface BrandLogoProps {
  brand: string | null | undefined;
  size?: number;
  className?: string;
}

export function BrandLogo({ brand, size = 20, className }: BrandLogoProps) {
  const [failed, setFailed] = useState(false);

  if (!brand) return null;

  const domain = getBrandDomain(brand);
  const logoUrl = `https://logo.clearbit.com/${domain}`;

  if (failed) {
    return (
      <div
        className={cn(
          "rounded flex items-center justify-center text-white font-semibold shrink-0",
          getInitialColor(brand),
          className
        )}
        style={{ width: size, height: size, fontSize: size * 0.45 }}
        title={brand}
      >
        {brand.charAt(0).toUpperCase()}
      </div>
    );
  }

  return (
    <img
      src={logoUrl}
      alt={`${brand} logo`}
      className={cn("rounded object-contain shrink-0", className)}
      style={{ width: size, height: size }}
      onError={() => setFailed(true)}
      loading="lazy"
    />
  );
}
