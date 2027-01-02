import IonIcons from "@expo/vector-icons/Ionicons";
import { RNHostView } from "@expo/ui";

import { IIconProps } from "./Icon.ios";

// compose stretches icons unless hosted
export function Icon({
  name,
  size,
  color,
}: IIconProps) {
  return (
    <RNHostView matchContents>
      <IonIcons name={name} size={size} color={color} importantForAccessibility="no" />
    </RNHostView>
  );
}