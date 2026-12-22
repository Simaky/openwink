import { useEffect, useRef, useState } from "react";
import { ImageSourcePropType, Platform, Text, TextStyle, View } from "react-native";
import IonIcons from "@expo/vector-icons/Ionicons";
import { Column, Host, RNHostView, Text as NativeText } from "@expo/ui";
import { Icon, IconButton, TooltipBox, TooltipBoxRef } from "@expo/ui/jetpack-compose";
import { Button, Popover } from "@expo/ui/swift-ui";
import { buttonStyle, labelStyle, tint } from "@expo/ui/swift-ui/modifiers";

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
}

export function TooltipHeader({
  tooltipContent,
  tooltipTitle,
  parentControl,
  titleStyle,
}: ITooltipHeaderProps) {
  const { theme, colorTheme, themeName } = useColorTheme();
  const [tooltipOpen, setTooltipOpen] = useState(false);
  const tooltipRef = useRef<TooltipBoxRef>(null);
  const [tooltipKey, setTooltipKey] = useState(0);
  const [androidIcon, setAndroidIcon] = useState(null as ImageSourcePropType | null);

  const isOpen = parentControl ? parentControl.tooltipOpen : tooltipOpen;
  const setOpen = parentControl ? parentControl.setTooltipOpen : setTooltipOpen;

  // compose tooltips only open through the ref, closing remounts them
  useEffect(() => {
    if (Platform.OS === "android" && !isOpen) setTooltipKey((key) => key + 1);
  }, [isOpen]);

  useEffect(() => {
    if (Platform.OS !== "android") return;
    IonIcons.getImageSource("information-circle-outline", 24, colorTheme.headerTextColor).then((icon) => setAndroidIcon(icon as ImageSourcePropType));
  }, []);

  const content = (
    <View style={{ width: Platform.OS === "ios" ? 280 : 240, paddingHorizontal: Platform.OS === "ios" ? 20 : 0, paddingVertical: Platform.OS === "ios" ? 16 : 0 }}>
      {tooltipContent}
    </View>
  );

  return (
    <View style={[theme.tooltipContainerView, { justifyContent: "center" }]}>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.75}
        style={[theme.tooltipText, { flexShrink: 1 }, titleStyle, Platform.OS === "ios" && { fontFamily: "System", fontSize: 17, fontWeight: "600", color: `${colorTheme.textColor}99` }]}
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
                <Button
                  label="Info"
                  systemImage="info.circle"
                  onPress={() => setOpen(true)}
                  modifiers={[labelStyle("iconOnly"), buttonStyle("borderless"), tint(`${colorTheme.textColor}99`)]}
                />
              </Popover.Trigger>
              <Popover.Content>
                <RNHostView matchContents>{content}</RNHostView>
              </Popover.Content>
            </Popover>
            : <TooltipBox ref={tooltipRef} key={tooltipKey} isPersistent>
              <IconButton onClick={() => { setOpen(true); tooltipRef.current?.show(); }}>
                {androidIcon ? <Icon source={androidIcon} tint={colorTheme.headerTextColor} size={24} /> : <></>}
              </IconButton>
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