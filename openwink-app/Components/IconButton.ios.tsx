import { Button } from "@expo/ui/swift-ui";
import { buttonBorderShape, buttonStyle, controlSize, imageScale, labelStyle, tint } from "@expo/ui/swift-ui/modifiers";

import { useColorTheme } from "../hooks/useColorTheme";
import { IIconProps, SYMBOLS } from "./Icon.ios";

export interface IIconButtonProps {
  icon: IIconProps["name"];
  // read by screen readers
  label: string;
  // for a button on its own, ios shows it as round glass
  large?: boolean;
  destructive?: boolean;
  onPress: () => void;
}

export function IconButton({
  icon,
  label,
  large,
  destructive,
  onPress,
}: IIconButtonProps) {
  const { colorTheme } = useColorTheme();

  return (
    <Button
      label={label}
      systemImage={SYMBOLS[icon]}
      role={destructive ? "destructive" : undefined}
      onPress={onPress}
      modifiers={[
        labelStyle("iconOnly"),
        ...(large ? [buttonStyle("glass"), buttonBorderShape("circle"), controlSize("large")] : [buttonStyle("borderless"), imageScale("large")]),
        tint(destructive ? colorTheme.warning : colorTheme.headerTextColor),
      ]}
    />
  );
}