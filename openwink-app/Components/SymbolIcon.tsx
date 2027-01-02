import { Platform } from "react-native";
import { SymbolView, SymbolViewProps } from "expo-symbols";

interface ISymbolIconProps {
  children: React.ReactElement<{ size: number; color: string }>;
  symbol: SymbolViewProps["name"];
}

// same as HostIcon, for icons outside of a Host
export function SymbolIcon({
  children,
  symbol,
}: ISymbolIconProps) {
  if (Platform.OS === "android") return children;

  return <SymbolView name={symbol} size={children.props.size - 3} tintColor={children.props.color} />;
}