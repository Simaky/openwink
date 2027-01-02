import { useState } from "react";
import { Text, TextStyle, View } from "react-native";
import { RNHostView } from "@expo/ui";
import { Button, Popover } from "@expo/ui/swift-ui";
import { buttonStyle, labelStyle, tint } from "@expo/ui/swift-ui/modifiers";

import { useColorTheme } from "../hooks/useColorTheme";
import { ThemeHost } from "./ThemeHost";

export interface ITooltipHeaderProps {
  tooltipContent: React.ReactElement<any, string | React.JSXElementConstructor<any>>;
  tooltipTitle: string;
  titleStyle?: TextStyle;
  parentControl?: {
    tooltipOpen: boolean;
    setTooltipOpen: React.Dispatch<React.SetStateAction<boolean>>;
  }
}

// nothing else can open while the popover is still dismissing
export const TOOLTIP_CLOSE_DURATION = 500;

export function TooltipHeader({
  tooltipContent,
  tooltipTitle,
  parentControl,
  titleStyle,
}: ITooltipHeaderProps) {
  const { theme, colorTheme } = useColorTheme();
  const [tooltipOpen, setTooltipOpen] = useState(false);

  const isOpen = parentControl ? parentControl.tooltipOpen : tooltipOpen;
  const setOpen = parentControl ? parentControl.setTooltipOpen : setTooltipOpen;

  return (
    <View style={theme.tooltipContainerView}>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.75}
        style={[theme.tooltipText, { color: `${colorTheme.textColor}99` }, titleStyle]}
      >
        {tooltipTitle}
      </Text>

      <ThemeHost matchContents>
        <Popover isPresented={isOpen} onIsPresentedChange={setOpen} arrowEdge="top">
          <Popover.Trigger>
            <Button
              label="Info"
              systemImage="info.circle"
              onPress={() => setOpen(true)}
              modifiers={[labelStyle("iconOnly"), buttonStyle("borderless"), tint(`${colorTheme.textColor}99`)]}
            />
          </Popover.Trigger>
          <Popover.Content>
            <RNHostView matchContents>
              <View style={{ width: 280, paddingHorizontal: 20, paddingVertical: 16 }}>
                {tooltipContent}
              </View>
            </RNHostView>
          </Popover.Content>
        </Popover>
      </ThemeHost>
    </View>
  )
}