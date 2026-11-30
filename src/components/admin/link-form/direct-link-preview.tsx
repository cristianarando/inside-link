import { useState } from "react";
import { ArrowDown } from "lucide-react";
import {
  CompactDirectLinkCard,
  PublicLinkCard,
} from "@/components/public-links/public-link-cards";
import { Input, Select } from "@/components/ui/primitives";
import {
  evaluateSmartRouting,
  ROUTING_DEVICES,
  ROUTING_OS_LIST,
  type RoutingRule,
} from "@/lib/smart-routing";
import { getCanonicalHost } from "@/lib/env";
import type { PublicLinkDTO, SiteSettingsDTO } from "@/lib/types/link-dto";

export function DirectLinkPreview({
  item,
  visible,
  settings,
  destination,
  rules,
}: {
  item: PublicLinkDTO;
  visible: boolean;
  settings?: SiteSettingsDTO;
  destination: string;
  rules: RoutingRule[];
}) {
  const [language, setLanguage] = useState("en");
  const [device, setDevice] = useState("desktop");
  const [country, setCountry] = useState("");
  const [os, setOs] = useState("");
  const match = evaluateSmartRouting(rules, {
    acceptLanguage: language,
    device,
    country,
    os,
  });
  const layout = settings?.directoryLayout || "grouped";
  return (
    <section className="direct-preview">
      <header>
        <h3>Directory card</h3>
        <span>{visible ? "Listed" : "Hidden from directory"}</span>
      </header>
      <div className="sample-card" inert>
        {settings && layout !== "grouped" ? (
          <PublicLinkCard
            item={item}
            layout={layout}
            settings={settings}
            canonicalHost={getCanonicalHost()}
            isCopied={false}
            activeTag=""
            allowWideBentoSpotlight={false}
            onCopy={() => {}}
            onTagClick={() => {}}
          />
        ) : (
          <CompactDirectLinkCard
            item={item}
            isCopied={false}
            onCopy={() => {}}
          />
        )}
      </div>
      <h3>Redirect preview</h3>
      <div className="route-path">
        <small>Short URL</small>
        <code>{item.shortUrl}</code>
        <ArrowDown size={15} />
        <small>{match ? "Matching rule" : "Default destination"}</small>
        <output>{match || destination || "Enter a destination URL"}</output>
      </div>
      {rules.length > 0 && (
        <fieldset
          onKeyDown={(event) => {
            if (
              event.key === "Enter" &&
              event.target instanceof HTMLInputElement
            )
              event.preventDefault();
          }}
        >
          <legend>Test a visitor</legend>
          <div className="grid grid-cols-2 gap-3">
            <label>
              Language
              <Input
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
              />
            </label>
            <label>
              Device
              <Select
                value={device}
                onChange={(e) => setDevice(e.target.value)}
              >
                {ROUTING_DEVICES.map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </Select>
            </label>
            <label>
              Country
              <Input
                placeholder="e.g. US"
                maxLength={2}
                value={country}
                onChange={(e) => setCountry(e.target.value)}
              />
            </label>
            <label>
              Operating system
              <Select value={os} onChange={(e) => setOs(e.target.value)}>
                <option value="">Unspecified</option>
                {ROUTING_OS_LIST.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </Select>
            </label>
          </div>
        </fieldset>
      )}
    </section>
  );
}
