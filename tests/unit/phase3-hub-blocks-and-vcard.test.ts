import { describe, expect, it } from "vitest";
import { renderRichExtraBlockHtml } from "@/components/hub/hub-blocks-renderer";
import { renderHubDocumentHtml } from "@/components/hub/hub-document-renderer";
import { DEFAULT_PRO_WIDGETS_CONFIG } from "@/lib/pro-widgets";
import { resolveThemeTokens } from "@/lib/themes";
import type { SiteSettingsDTO } from "@/lib/types/link-dto";
import { HubLinkItemSchema } from "@/lib/validations/link.schema";
import { buildVCardString } from "@/lib/vcard";

describe("Phase 3 HUB note & donation blocks and RFC 6350 vCard builder", () => {
  it("validates note and donation blocks with HubLinkItemSchema", () => {
    const validNote = HubLinkItemSchema.safeParse({
      id: "note-1",
      kind: "note",
      label: "Architecture Notes",
      sublabel: "Quick overview of module boundaries",
      noteContent: "Full markdown-free engineering note content.",
      icon: "file-text",
      variant: "secondary",
    });
    expect(validNote.success).toBe(true);

    const invalidNote = HubLinkItemSchema.safeParse({
      id: "note-empty",
      kind: "note",
      label: "Empty Note",
      noteContent: "   ",
      sublabel: "",
    });
    expect(invalidNote.success).toBe(false);

    const validDonation = HubLinkItemSchema.safeParse({
      id: "tip-1",
      kind: "donation",
      label: "Buy Me a Coffee",
      sublabel: "Support maintenance",
      url: "https://buymeacoffee.com/cristianarando",
      donationBadge: "$3 Coffee",
      icon: "sparkles",
      variant: "primary",
    });
    expect(validDonation.success).toBe(true);

    const unsafeDonation = HubLinkItemSchema.safeParse({
      id: "tip-bad",
      kind: "donation",
      label: "Bad Tip",
      url: "javascript:alert(1)",
    });
    expect(unsafeDonation.success).toBe(false);
  });

  it("renders note & donation blocks with HTML escaping and includes note reader dialog", () => {
    const noteHtml = renderRichExtraBlockHtml({
      id: "n-xss",
      kind: "note",
      label: 'Design <script>alert("x")</script>',
      sublabel: "Summary preview",
      noteContent: 'Line 1\n" onclick="alert(1)',
      icon: "file-text",
      variant: "secondary",
    });
    expect(noteHtml).toContain("data-note-open");
    expect(noteHtml).toContain("data-copy-note");
    expect(noteHtml).not.toContain("<script>alert");
    expect(noteHtml).toContain("&quot; onclick=&quot;alert(1)");

    const donationHtml = renderRichExtraBlockHtml({
      id: "d-1",
      kind: "donation",
      label: "Sponsor Research",
      sublabel: "Zero platform fees",
      url: "https://ko-fi.com/cristianarando",
      donationBadge: "$5 Tier",
      icon: "sparkles",
      variant: "primary",
    });
    expect(donationHtml).toContain('class="donation-card"');
    expect(donationHtml).toContain("$5 Tier");
    expect(donationHtml).toContain("https://ko-fi.com/cristianarando");

    const doc = renderHubDocumentHtml({
      slug: "research-hub",
      shortUrl: "https://links.cristianarando.dev/research-hub",
      title: "Research HUB",
      description: "Notes & support",
      category: "research",
      tags: ["notes"],
      hubLinks: [
        {
          id: "n-1",
          kind: "note",
          label: "Summary Note",
          sublabel: "Short line",
          noteContent: "Full detailed note text",
          icon: "file-text",
          variant: "secondary",
        },
        {
          id: "d-1",
          kind: "donation",
          label: "Buy Coffee",
          url: "https://buymeacoffee.com/cristian",
          donationBadge: "$3",
          icon: "sparkles",
          variant: "primary",
        },
      ],
      theme: null,
      hubAppearance: null,
      hasPin: false,
      isPublic: true,
      isNoindex: false,
    });
    expect(doc).toContain("data-hub-note-dialog");
    expect(doc).toContain("data-note-open");
    expect(doc).toContain("donation-card");
  });

  it("builds RFC 6350 vCard 4.0 string with escaped fields and CRLF line endings", () => {
    const mockSettings: SiteSettingsDTO = {
      id: "default",
      displayName: "Cristian Arando",
      headline: "Systems Engineer; Lead, Dev",
      bio: "Line A\nLine B, with comma",
      avatarUrl: "https://cristianarando.dev/avatar.png",
      statusText: null,
      statusColor: "emerald",
      statusHref: null,
      themePreset: "arctic-mono",
      customAccentHex: null,
      surfaceTone: "obsidian",
      glowIntensity: "subtle",
      cardStyle: "glass",
      directoryLayout: "bento",
      showProjectThumbnails: true,
      backgroundStyle: "minimal",
      backgroundImageUrl: null,
      backgroundScrimOpacity: 62,
      backgroundBlur: 0,
      fontPair: "geist-jetbrains",
      ambientParticles: "none",
      titleEffect: "static",
      heroStyle: "compact",
      heroBannerUrl: null,
      socialChipsStyle: "default",
      scrollAutoActivate: false,
      stickyMobileBar: false,
      vcardEnabled: true,
      proWidgets: DEFAULT_PRO_WIDGETS_CONFIG,
      socialLinks: [
        {
          id: "s1",
          platform: "github",
          label: "GitHub",
          url: "https://github.com/cristianarando",
        },
        {
          id: "s2",
          platform: "email",
          label: "Email",
          url: "mailto:hello@cristianarando.dev",
        },
      ],
      resolvedTheme: resolveThemeTokens(),
      updatedAt: "2026-01-01T00:00:00.000Z",
    };

    const vcf = buildVCardString(
      mockSettings,
      "https://links.cristianarando.dev",
    );
    expect(vcf).toContain("BEGIN:VCARD\r\nVERSION:4.0\r\n");
    expect(vcf).toContain("FN:Cristian Arando\r\n");
    expect(vcf).toContain("N:Arando;Cristian;;;\r\n");
    expect(vcf).toContain("TITLE:Systems Engineer\\; Lead\\, Dev\r\n");
    expect(vcf).toContain("NOTE:Line A\\nLine B\\, with comma\r\n");
    expect(vcf).toContain("EMAIL;TYPE=work:hello@cristianarando.dev\r\n");
    expect(vcf).toContain(
      "URL;TYPE=github:https://github.com/cristianarando\r\n",
    );
    expect(vcf.endsWith("END:VCARD\r\n")).toBe(true);
  });
});
