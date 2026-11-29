import type { AnchorHTMLAttributes } from "react";

type ExternalLinkProps = Omit<
  AnchorHTMLAttributes<HTMLAnchorElement>,
  "target" | "rel"
>;

/**
 * Link to another site in a new tab, always with rel="noopener noreferrer":
 * the other site can't control this tab through `window.opener` (reverse
 * tabnabbing) and isn't told which page the visitor came from.
 */
export default function ExternalLink(props: ExternalLinkProps) {
  return <a {...props} target="_blank" rel="noopener noreferrer" />;
}
