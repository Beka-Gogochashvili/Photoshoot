"use client";

import Image, { type ImageLoader, type ImageProps } from "next/image";

/** Customer photos come from Cloudinary, which resizes them itself. */
const cloudinary: ImageLoader = ({ src, width }) => src.replace(/,w_\d+/, `,w_${width}`);

export function ShotImage({ src, alt, ...rest }: Omit<ImageProps, "src"> & { src: string }) {
  return <Image src={src} alt={alt} loader={src.startsWith("https://res.cloudinary.com/") ? cloudinary : undefined} {...rest} />;
}
