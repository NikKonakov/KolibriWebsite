import { describe, expect, it } from "vitest";
import {
  isPhotoFile,
  isReadyToServe,
  libraryPath,
  outputPaths,
  photoFileName,
} from "./photos.mjs";

describe("photo file names", () => {
  it("accepts the names Pages CMS writes", () => {
    expect(isPhotoFile("concert-stage.webp")).toBe(true);
    expect(isPhotoFile("IMG_2041.JPG")).toBe(true);
    expect(isPhotoFile("photo.png")).toBe(true);
    // rename: random in .pages.yml: 24 hex characters and the lowercased
    // extension (Pages CMS, src/lib/media-upload-name.ts).
    expect(isPhotoFile("5f2b9c0e1a3d4b6c7e8f9a0b.jpg")).toBe(true);
  });

  it("refuses other files, odd names and names that clash with thumbnails", () => {
    expect(isPhotoFile("notes.txt")).toBe(false);
    expect(isPhotoFile("clip.mp4")).toBe(false);
    expect(isPhotoFile("my photo.jpg")).toBe(false);
    expect(isPhotoFile("../secret.jpg")).toBe(false);
    expect(isPhotoFile(".hidden.jpg")).toBe(false);
    expect(isPhotoFile("concert-thumb.webp")).toBe(false);
  });

  it("reads a content path only inside the photo folder", () => {
    expect(photoFileName("/photos/concert.jpg")).toBe("concert.jpg");
    expect(photoFileName("/gallery/concert.jpg")).toBeNull();
    expect(photoFileName("/photos/../.env")).toBeNull();
    expect(photoFileName("https://example.com/photos/a.jpg")).toBeNull();
    expect(photoFileName(42)).toBeNull();
  });

  it("tells a library photo the build can't use from a path outside the library", () => {
    // Pages CMS can rename a photo to any name and move it into a folder.
    expect(libraryPath("/photos/Ёлка 2026.webp")).toBe("Ёлка 2026.webp");
    expect(photoFileName("/photos/Ёлка 2026.webp")).toBeNull();
    expect(libraryPath("/photos/2026/concert.jpg")).toBe("2026/concert.jpg");
    expect(photoFileName("/photos/2026/concert.jpg")).toBeNull();
    expect(libraryPath("/gallery/concert.jpg")).toBeNull();
    expect(libraryPath(null)).toBeNull();
  });

  it("names the processed files after the source", () => {
    expect(outputPaths("IMG_2041.JPG")).toEqual({
      src: "/photos/IMG_2041.webp",
      thumb: "/photos/IMG_2041-thumb.webp",
    });
  });
});

describe("isReadyToServe", () => {
  const clean = { format: "webp", width: 1024, height: 626 };

  it("copies small, clean WebP files as they are", () => {
    expect(isReadyToServe(clean)).toBe(true);
  });

  it("re-encodes anything with metadata, the wrong format, size or rotation", () => {
    expect(isReadyToServe({ ...clean, exif: Buffer.from("GPS") })).toBe(false);
    expect(isReadyToServe({ ...clean, icc: Buffer.from("P3") })).toBe(false);
    expect(isReadyToServe({ ...clean, format: "jpeg" })).toBe(false);
    expect(isReadyToServe({ ...clean, width: 4000 })).toBe(false);
    expect(isReadyToServe({ ...clean, orientation: 6 })).toBe(false);
  });
});
