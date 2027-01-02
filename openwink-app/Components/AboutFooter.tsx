import { Linking, Platform, Pressable, Text, View } from "react-native";
import IonIcons from "@expo/vector-icons/Ionicons";
import { SymbolView } from "expo-symbols";
import { useColorTheme } from "../hooks/useColorTheme";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSequence, withTiming } from "react-native-reanimated";
import { useState } from "react";
import { FlyinMiataLogoFMSVG } from "./SVG";

const ANIMATION_STYLE = Easing.linear;
const ANIMATION_DURATION_MS = 150;

// tbd when product launches
const FM_URL = "https://flyinmiata.com/";

export function AboutFooter({ }) {

  const openGithub = async (type: "module" | "software") => {
    if (type === "module")
      await Linking.openURL("https://github.com/pyroxenes/openwink-hardware-module");
    else if (type === "software")
      await Linking.openURL("https://github.com/seasaltsaige/openwink");
  }

  const [popupOpen, setPopupOpen] = useState(Platform.OS === "ios");

  const open = () => {
    setPopupOpen(true);
  }

  const close = () => {
    setPopupOpen(false);
  }

  const { theme, colorTheme } = useColorTheme();
  return (
    <>
      <View
        style={[
          theme.infoFooterContainer,
          {
            flexDirection: "column",
            rowGap: 5,
            overflow: "hidden",
            position: "relative",
            height: "auto",
          },
        ]}>

        <Pressable
          hitSlop={10}
          onPress={() => popupOpen ? close() : open()}
        >
          {({ pressed }) => (
            Platform.OS === "ios" ?
              <SymbolView
                size={18}
                tintColor={`${pressed ? colorTheme.buttonColor : colorTheme.headerTextColor}99`}
                name={popupOpen ? "chevron.down" : "chevron.up"} />
              : <IonIcons
                size={25}
                color={`${pressed ? colorTheme.buttonColor : colorTheme.headerTextColor}99`}
                name={popupOpen ? "chevron-down" : "chevron-up"} />
          )}
        </Pressable>

        {
          popupOpen ?
            <>

              {/* <View style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 15,
              }}>
                <Text style={[theme.infoFooterText, { fontSize: 20, fontFamily: "IBMPlexSans_500Medium", marginBottom: 5, }]}>
                  A
                </Text>
                <Pressable onPress={() => Linking.openURL(FM_URL)}>
                  {
                    ({ pressed }) =>
                      <FlyinMiataLogoFMSVG
                        pressColor="#0057B8"
                        pressed={pressed}
                      />
                  }
                </Pressable>

                <Text style={[theme.infoFooterText, { fontSize: 20, fontFamily: "IBMPlexSans_500Medium" }]}>
                  Collaboration
                </Text>
              </View> */}

              <View style={{
                display: "flex",
                flexDirection: "row",
                flexWrap: Platform.OS === "ios" ? "wrap" : "nowrap",
                alignItems: "center",
                justifyContent: "center",
                columnGap: 4
              }}>
                <Text style={[theme.infoFooterText, Platform.OS === "ios" && { fontFamily: "System" }]}>
                  Module hardware developed and maintained by
                </Text>

                <Pressable
                  onPress={() => openGithub("module")}
                >
                  {
                    ({ pressed }) => <Text style={[theme.infoFooterText, {
                      color: pressed ? colorTheme.buttonColor : colorTheme.headerTextColor,
                      textDecorationLine: "underline",
                      fontWeight: "500",
                      fontFamily: Platform.OS === "ios" ? "System" : theme.infoFooterText.fontFamily
                    }]}>
                      @pyroxenes
                    </Text>
                  }

                </Pressable>
              </View>

              <View style={{
                display: "flex",
                flexDirection: "row",
                flexWrap: Platform.OS === "ios" ? "wrap" : "nowrap",
                alignItems: "center",
                justifyContent: "center",
                columnGap: 4
              }}>
                <Text style={[theme.infoFooterText, Platform.OS === "ios" && { fontFamily: "System" }]}>

                  Module software developed and maintained by
                </Text>
                <Pressable
                  onPress={() => openGithub("software")}
                >
                  {
                    ({ pressed }) => <Text style={[theme.infoFooterText, {
                      color: pressed ? colorTheme.buttonColor : colorTheme.headerTextColor,
                      textDecorationLine: "underline",
                      fontWeight: "500",
                      fontFamily: Platform.OS === "ios" ? "System" : theme.infoFooterText.fontFamily
                    }]}>
                      @seasaltsaige
                    </Text>
                  }

                </Pressable>
              </View>



            </>
            : <></>
        }
      </View>
    </>
  )

}