import { Button, HStack, Image, Spacer, Text } from "@expo/ui/swift-ui";
import { accessibilityElement, buttonStyle, contentShape, fixedSize, font, foregroundStyle, frame, listRowBackground, shapes } from "@expo/ui/swift-ui/modifiers";

import { useColorTheme } from "../hooks/useColorTheme";
import { IIconProps, SYMBOLS } from "./Icon.ios";

export interface IRowProps {
  title: string;
  // text on the right
  value?: string;
  icon?: IIconProps["name"];
  chevron?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  // controls on the right
  children?: React.ReactNode;
}

export function Row({
  title,
  value,
  icon,
  chevron,
  disabled,
  onPress,
  children,
}: IRowProps) {
  const { colorTheme } = useColorTheme();
  const rowBackground = listRowBackground(colorTheme.backgroundSecondaryColor);

  const content = (
    <HStack spacing={12} modifiers={[contentShape(shapes.rectangle()), rowBackground, ...(value ? [accessibilityElement("combine")] : [])]}>
      {icon && <Image systemName={SYMBOLS[icon]} size={21} color={colorTheme.headerTextColor} modifiers={[frame({ width: 30, height: 24 })]} />}
      <Text modifiers={disabled ? [foregroundStyle(colorTheme.disabledButtonColor)] : undefined}>{title}</Text>
      <Spacer />
      {value && <Text modifiers={[foregroundStyle(`${colorTheme.textColor}99`)]}>{value}</Text>}
      {children && <HStack spacing={20} modifiers={[fixedSize()]}>{children}</HStack>}
      {chevron && <Image systemName="chevron.right" modifiers={[font({ textStyle: "footnote", weight: "semibold" }), foregroundStyle({ type: "hierarchical", style: "tertiary" })]} />}
    </HStack>
  );

  // voiceover would announce a plain row as a button
  if (!onPress) return content;

  return <Button onPress={disabled ? undefined : onPress} modifiers={[buttonStyle("plain"), rowBackground]}>{content}</Button>;
}