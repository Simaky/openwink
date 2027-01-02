import { IconButton as ComposeIconButton } from "@expo/ui/jetpack-compose";
import { semantics } from "@expo/ui/jetpack-compose/modifiers";

import { useColorTheme } from "../hooks/useColorTheme";
import { Icon } from "./Icon";
import { IIconButtonProps } from "./IconButton.ios";

export function IconButton({
  icon,
  label,
  large,
  destructive,
  onPress,
}: IIconButtonProps) {
  const { colorTheme } = useColorTheme();

  return (
    <ComposeIconButton onClick={onPress} modifiers={[semantics({ contentDescription: label })]}>
      <Icon name={icon} size={large ? 24 : 20} color={destructive ? colorTheme.warning : colorTheme.headerTextColor} />
    </ComposeIconButton>
  );
}