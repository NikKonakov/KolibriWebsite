import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// The photo library, as the photo step found it.
const library = vi.hoisted(() => new Set<string>());

vi.mock("@/content/photos", () => ({
  hasPhoto: (path: string) => library.has(path),
  photoFile: (path: string) => ({ src: path, thumb: path }),
}));
vi.mock("@/content/editable", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/content/editable")>()),
  galleryContent: {
    items: [
      { photo: "/photos/stage.jpg", alt: { ru: "Сцена", en: "Stage" } },
      { photo: "/photos/class.jpg", alt: { ru: "Класс", en: "Class" } },
    ],
  },
}));

/** The gallery and its section with only `photos` left in the library. */
async function withLibrary(...photos: string[]) {
  library.clear();
  for (const photo of photos) library.add(photo);
  vi.resetModules();
  const { gallery } = await import("@/content/gallery");
  const { default: GallerySection } = await import("./GallerySection");
  return { gallery, html: renderToString(<GallerySection />) };
}

describe("GallerySection", () => {
  it("leaves out a photo gone from the library", async () => {
    const { gallery, html } = await withLibrary("/photos/stage.jpg");
    expect(gallery.map((photo) => photo.src)).toEqual(["/photos/stage.jpg"]);
    expect(html).toContain('id="gallery"');
    expect(html).not.toContain("/photos/class.jpg");
  });

  it("is hidden when no photo is left", async () => {
    const { gallery, html } = await withLibrary();
    expect(gallery).toEqual([]);
    expect(html).toBe("");
  });
});
