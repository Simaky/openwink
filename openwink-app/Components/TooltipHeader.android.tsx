import { useEffect, useRef, useState } from "react";
import { ImageSourcePropType, Text, View } from "react-native";
import IonIcons from "@expo/vector-icons/Ionicons";
import { Column, RNHostView, Text as NativeText } from "@expo/ui";
import { Icon, IconButton, TooltipBox, TooltipBoxRef } from "@expo/ui/jetpack-compose";

import { useColorTheme } from "../hooks/useColorTheme";
import { ThemeHost } from "./ThemeHost";
import { ITooltipHeaderProps } from "./TooltipHeader.ios";

export const TOOLTIP_CLOSE_DURATION = 0;

export function TooltipHeader({
  tooltipContent,
  tooltipTitle,
  parentControl,
  titleStyle,
}: ITooltipHeaderProps) {
  const { theme, colorTheme } = useColorTheme();
  const [tooltipOpen, setTooltipOpen] = useState(false);
  const tooltipRef = useRef<TooltipBoxRef>(null);
  const [tooltipKey, setTooltipKey] = useState(0);
  const [icon, setIcon] = useState(null as ImageSourcePropType | null);

  const isOpen = parentControl ? parentControl.tooltipOpen : tooltipOpen;
  const setOpen = parentControl ? parentControl.setTooltipOpen : setTooltipOpen;

  // compose tooltips only open through the ref, closing remounts them
  useEffect(() => {
    if (!isOpen) setTooltipKey((key) => key + 1);
  }, [isOpen]);

  useEffect(() => {
    IonIcons.getImageSource("information-circle-outline", 24, colorTheme.headerTextColor).then((icon) => setIcon(icon as ImageSourcePropType));
  }, []);

  return (
    <View style={theme.tooltipContainerView}>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.75}
        style={[theme.tooltipText, titleStyle]}
      >
        {tooltipTitle}
      </Text>

      <ThemeHost matchContents>
        <TooltipBox ref={tooltipRef} key={tooltipKey} isPersistent>
          <IconButton onClick={() => { setOpen(true); tooltipRef.current?.show(); }}>
            {icon ? <Icon source={icon} tint={colorTheme.headerTextColor} size={24} /> : <></>}
          </IconButton>
          <TooltipBox.RichTooltip
            containerColor={colorTheme.backgroundSecondaryColor}
            contentColor={colorTheme.textColor}
          >
            {/* title slot leaves a big gap above hosted text */}
            <TooltipBox.RichTooltip.Text>
              <Column spacing={4} style={{ paddingVertical: 8 }}>
                <NativeText textStyle={{ fontSize: 14, fontWeight: "500", color: colorTheme.headerTextColor }}>{tooltipTitle}</NativeText>
                <RNHostView matchContents>
                  <View style={{ width: 240 }}>
                    {tooltipContent}
                  </View>
                </RNHostView>
              </Column>
            </TooltipBox.RichTooltip.Text>
          </TooltipBox.RichTooltip>
        </TooltipBox>
      </ThemeHost>
    </View>
  )
}