import NextImage, { type ImageProps } from "next/image";
import { placeAlt } from "@/lib/place-alt";

/** next/image for public pages: the hospital's own photographs always carry the hospital name and location in their alt text. */
export default function Image(props: ImageProps) {
  return <NextImage {...props} alt={placeAlt(typeof props.src === "string" ? props.src : "", props.alt)} />;
}
