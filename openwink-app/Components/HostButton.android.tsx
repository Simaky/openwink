import { Text } from "@expo/ui";
import { Button, FilledTonalButton } from "@expo/ui/jetpack-compose";
import { fillMaxWidth } from "@expo/ui/jetpack-compose/modifiers";

import { useColorTheme } from "../hooks/useColorTheme";
import { IHostButtonProps } from "./HostButton.ios";

export function HostButton({
  text,
  primary,
  disabled,
  onPress,
}: IHostButtonProps) {
  const { colorTheme } = useColorTheme();
  const AndroidButton = primary ? Button : FilledTonalButton;

  return (
    <AndroidButton
      modifiers={[fillMaxWidth()]}
      enabled={!disabled}
      onClick={onPress}
      colors={{
        containerColor: primary ? colorTheme.buttonColor : colorTheme.backgroundSecondaryColor,
        contentColor: primary ? colorTheme.buttonTextColor : colorTheme.headerTextColor,
        disabledContainerColor: `${colorTheme.textColor}1F`,
        disabledContentColor: `${colorTheme.textColor}61`,
      }}
    >
      <Text>{text}</Text>
    </AndroidButton>
  );
}