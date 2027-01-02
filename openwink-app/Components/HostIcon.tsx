import { Platform } from "react-native";
import { RNHostView } from "@expo/ui";
import { Image, ImageProps } from "@expo/ui/swift-ui";
import { frame } from "@expo/ui/swift-ui/modifiers";

interface IHostIconProps {
  children: React.ReactElement<{ size: number; color: string }>;
  symbol?: ImageProps["systemName"];
}

// compose stretches row icons unless hosted
export function HostIcon({
  children,
  symbol,
}: IHostIconProps) {
  if (Platform.OS === "android") return <RNHostView matchContents>{children}</RNHostView>;
  if (!symbol) return children;

  return <Image systemName={symbol} size={children.props.size - 3} color={children.props.color} modifiers={[frame({ width: children.props.size + 6, height: children.props.size })]} />;
}