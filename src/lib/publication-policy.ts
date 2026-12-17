import type { LinkDTO } from "@/lib/types/link-dto";

// Editorial discovery is not access control: unlisted links still resolve by URL.
export function isPublicDirectoryVisible(
  link: Pick<LinkDTO, "isPublic" | "isActive" | "isExpired">,
  categoryVisible: boolean,
) {
  return categoryVisible && link.isPublic && link.isActive && !link.isExpired;
}

export function isPubliclyDiscoverable(
  link: LinkDTO,
  categoryVisible: boolean,
) {
  return (
    isPublicDirectoryVisible(link, categoryVisible) &&
    !link.isScheduled &&
    !link.isNoindex &&
    !link.hasPin &&
    !link.isAgeRestricted &&
    !link.isCloaked
  );
}

export function allowsRichPreview(link: LinkDTO, categoryVisible: boolean) {
  return (
    isPubliclyDiscoverable(link, categoryVisible) && link.ogMode !== "minimal"
  );
}
