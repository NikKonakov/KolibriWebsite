import {
  BookOpen,
  Drama,
  Globe,
  GraduationCap,
  Heart,
  LibraryBig,
  Lightbulb,
  Music,
  Palette,
  Pencil,
  Search,
  Star,
  User,
  Users,
  type LucideIcon,
} from "lucide-react";

/**
 * Icons a content card may use, by the name stored in content/*.json.
 * Pages CMS offers the same names in a list (.pages.yml), and the content
 * check accepts only these (ICON_NAMES in scripts/lib/content.mjs); a test
 * keeps the three lists equal.
 */
export const ICONS: Record<string, LucideIcon> = {
  "book-open": BookOpen,
  drama: Drama,
  search: Search,
  "library-big": LibraryBig,
  users: Users,
  "graduation-cap": GraduationCap,
  user: User,
  lightbulb: Lightbulb,
  star: Star,
  heart: Heart,
  music: Music,
  palette: Palette,
  globe: Globe,
  pencil: Pencil,
};

/** The icon stored under `name`, or a star when the name is unknown. */
export function iconFor(name: string): LucideIcon {
  return ICONS[name] ?? Star;
}

/** Card tiles alternate orange and teal: first orange, second teal, … */
export function toneAt(index: number): "orange" | "teal" {
  return index % 2 === 0 ? "orange" : "teal";
}
