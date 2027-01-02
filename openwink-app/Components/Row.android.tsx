import { ListItem, Row as ComposeRow, Text } from "@expo/ui/jetpack-compose";
import { clickable, clip, Shapes } from "@expo/ui/jetpack-compose/modifiers";

import { useColorTheme } from "../hooks/useColorTheme";
import { Icon } from "./Icon";
import { IRowProps } from "./Row.ios";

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
  const hasTrailing = !!(value || children || chevron);

  return (
    <ListItem
      // compose misses a slot added later, mount the row again
      key={`${!!icon}-${hasTrailing}`}
      colors={{ containerColor: colorTheme.backgroundSecondaryColor }}
      modifiers={[clip(Shapes.RoundedCorner(4)), ...(onPress && !disabled ? [clickable(onPress)] : [])]}
    >
      <ListItem.HeadlineContent>
        <Text color={disabled ? colorTheme.disabledButtonColor : undefined}>{title}</Text>
      </ListItem.HeadlineContent>
      {
        icon &&
        <ListItem.LeadingContent>
          <Icon name={icon} size={24} color={colorTheme.headerTextColor} />
        </ListItem.LeadingContent>
      }
      {
        hasTrailing &&
        <ListItem.TrailingContent>
          <ComposeRow verticalAlignment="center" horizontalArrangement={{ spacedBy: 6 }}>
            {value && <Text color={`${colorTheme.textColor}99`} style={{ typography: "bodyMedium" }}>{value}</Text>}
            {children}
            {chevron && <Icon name="chevron-forward" size={20} color={disabled ? colorTheme.disabledButtonColor : colorTheme.headerTextColor} />}
          </ComposeRow>
        </ListItem.TrailingContent>
      }
    </ListItem>
  );
}