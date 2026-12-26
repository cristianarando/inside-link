import { expect, it } from "vitest";
import { directoryUrl } from "@/lib/directory-url";

it("keeps campaign values and fragments across filter changes without forwarding arbitrary parameters", () => {
  const current = new URL(
    "https://links.example/?category=all&tag=old&utm_campaign=dos%20palabras&ref=boletin&utm_source=perfil&other=ignore#links",
  );
  const filters = new URLSearchParams({ q: "kerr", kind: "HUB" });
  const result = directoryUrl(current, filters);
  expect(result).toBe(
    "/?q=kerr&kind=HUB&ref=boletin&utm_source=perfil&utm_campaign=dos+palabras#links",
  );
  expect(filters.toString()).toBe("q=kerr&kind=HUB");
  expect(directoryUrl(new URL(result, current), new URLSearchParams())).toBe(
    "/?ref=boletin&utm_source=perfil&utm_campaign=dos+palabras#links",
  );
  expect(
    directoryUrl(
      new URL("https://links.example/?q=kerr"),
      new URLSearchParams(),
    ),
  ).toBe("/");
});
