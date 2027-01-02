import { Button, Column, Text } from "@expo/ui";
import { Button as SwiftButton, ButtonProps } from "@expo/ui/swift-ui";
import { buttonBorderShape, buttonStyle, controlSize, disabled as disabledModifier, foregroundStyle, frame, labelStyle, lineLimit, minimumScaleFactor, tint } from "@expo/ui/swift-ui/modifiers";

import { useColorTheme } from "../hooks/useColorTheme";

export interface IHostButtonProps {
  text: string;
  // ios shows a round button with this symbol instead of the text
  symbol?: ButtonProps["systemImage"];
  primary?: boolean;
  disabled?: boolean;
  onPress: () => void;
}

export function HostButton({
  text,
  symbol,
  primary,
  disabled = false,
  onPress,
}: IHostButtonProps) {
  const { colorTheme } = useColorTheme();
  const textColor = primary ? colorTheme.buttonTextColor : colorTheme.headerTextColor;

  if (symbol) return (
    <SwiftButton
      label={text}
      systemImage={symbol}
      onPress={onPress}
      modifiers={[labelStyle("iconOnly"), buttonStyle("glass"), buttonBorderShape("circle"), controlSize("large"), tint(colorTheme.headerTextColor), disabledModifier(disabled)]}
    />
  );

  return (
    <Column modifiers={[frame({ maxWidth: Infinity })]}>
      <Button
        style={{ width: "100%" }}
        modifiers={[buttonStyle(primary ? "glassProminent" : "glass"), controlSize("large")]}
        disabled={disabled}
        onPress={onPress}
      >
        <Text modifiers={[frame({ maxWidth: Infinity }), lineLimit(1), minimumScaleFactor(0.7), foregroundStyle(disabled ? { type: "hierarchical", style: "tertiary" } : textColor)]}>{text}</Text>
      </Button>
    </Column>
  );
}