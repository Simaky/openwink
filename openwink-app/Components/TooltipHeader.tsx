import { useEffect, useRef, useState } from "react";
import { Platform, Pressable, Text, TextStyle, View } from "react-native";
import IonIcons from "@expo/vector-icons/Ionicons";
import { Column, Host, RNHostView, Text as NativeText } from "@expo/ui";
import { TooltipBox, TooltipBoxRef } from "@expo/ui/jetpack-compose";
import { Popover } from "@expo/ui/swift-ui";

import { useColorTheme } from "../hooks/useColorTheme";
interface ITooltipHeaderProps {
  tooltipContent: React.ReactElement<any, string | React.JSXElementConstructor<any>>;
  tooltipTitle: string;
  useModal?: boolean;
  titleStyle?: TextStyle;
  parentControl?: {
    tooltipOpen: boolean;
    setTooltipOpen: React.Dispatch<React.SetStateAction<boolean>>;
  }
  iconStyle?: TextStyle
}

export function TooltipHeader({
  tooltipContent,
  tooltipTitle,
  parentControl,
  titleStyle,
  iconStyle,
}: ITooltipHeaderProps) {
  const { theme, colorTheme, themeName } = useColorTheme();
  const [tooltipOpen, setTooltipOpen] = useState(false);
  const tooltipRef = useRef<TooltipBoxRef>(null);
  const [tooltipKey, setTooltipKey] = useState(0);

  const isOpen = parentControl ? parentControl.tooltipOpen : tooltipOpen;
  const setOpen = parentControl ? parentControl.setTooltipOpen : setTooltipOpen;

  // compose tooltips only open through the ref, closing remounts them
  useEffect(() => {
    if (Platform.OS === "android" && !isOpen) setTooltipKey((key) => key + 1);
  }, [isOpen]);

  const icon = (
    <Pressable
      hitSlop={20}
      onPress={() => { setOpen(true); tooltipRef.current?.show(); }}
    >
      {
        ({ pressed }) => (
          <IonIcons style={[{ marginTop: 6 }, iconStyle]} color={pressed ? colorTheme.buttonColor : colorTheme.headerTextColor} size={24} name="help-circle-outline" />
        )
      }
    </Pressable>
  );

  const content = (
    <View style={{ width: 240, padding: Platform.OS === "ios" ? 12 : 0 }}>
      {tooltipContent}
    </View>
  );

  return (
    <View style={[theme.tooltipContainerView, { justifyContent: "center" }]}>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.75}
        style={[theme.tooltipText, { flexShrink: 1 }, titleStyle]}
      >
        {tooltipTitle}
      </Text>

      <Host
        matchContents
        colorScheme={themeName === "crystalWhite" ? "light" : "dark"}
        seedColor={colorTheme.buttonColor}
      >
        {
          Platform.OS === "ios" ?
            <Popover isPresented={isOpen} onIsPresentedChange={setOpen} arrowEdge="top">
              <Popover.Trigger>
                <RNHostView matchContents>{icon}</RNHostView>
              </Popover.Trigger>
              <Popover.Content>
                <RNHostView matchContents>{content}</RNHostView>
              </Popover.Content>
            </Popover>
            : <TooltipBox ref={tooltipRef} key={tooltipKey} isPersistent>
              <RNHostView matchContents>{icon}</RNHostView>
              <TooltipBox.RichTooltip
                containerColor={colorTheme.backgroundSecondaryColor}
                contentColor={colorTheme.textColor}
              >
                {/* title slot leaves a big gap above hosted text */}
                <TooltipBox.RichTooltip.Text>
                  <Column spacing={4} style={{ paddingVertical: 8 }}>
                    <NativeText textStyle={{ fontSize: 14, fontWeight: "500", color: colorTheme.headerTextColor }}>{tooltipTitle}</NativeText>
                    <RNHostView matchContents>{content}</RNHostView>
                  </Column>
                </TooltipBox.RichTooltip.Text>
              </TooltipBox.RichTooltip>
            </TooltipBox>
        }
      </Host>
    </View>
  )
}