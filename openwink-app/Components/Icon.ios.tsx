import { Image } from "@expo/ui/swift-ui";

export interface IIconProps {
  name: keyof typeof SYMBOLS;
  size: number;
  color: string;
}

// sf symbol for each ionicon
export const SYMBOLS = {
  "information-circle-outline": "info.circle",
  "build-outline": "wrench",
  "color-fill-outline": "paintpalette",
  "settings-outline": "gearshape",
  "document-text-outline": "doc.text",
  "sparkles-outline": "sparkles",
  "add": "plus",
  "create-outline": "square.and.pencil",
  "trash-outline": "trash",
  "chevron-forward": "chevron.right",
} as const;

export function Icon({
  name,
  size,
  color,
}: IIconProps) {
  return <Image systemName={SYMBOLS[name]} size={size} color={color} />;
}