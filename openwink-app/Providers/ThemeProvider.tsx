import { createContext, useCallback, useEffect, useMemo, useState } from "react";
import { Platform, StyleSheet, TextStyle, ViewStyle } from "react-native";
import { EdgeInsets, useSafeAreaInsets } from "react-native-safe-area-context";
import { setAppIcon } from "@howincodes/expo-dynamic-app-icon";

import { ColorTheme, ThemeColors } from "../helper/Constants";
import { ThemeStore } from "../Storage";

const ICON_NAME_BY_THEME: Record<ColorTheme.ThemeKey, string> = {
  crystalWhite: "white",
  brilliantBlack: "black",
  classicRed: "red",
  sunburstYellow: "yellow",
  marinerBlue: "blue",
  britishRacingGreen: "green",
};

// the ios system font takes a weight, ibm plex has a family per weight
const FONTS: Record<"regular" | "medium" | "bold", TextStyle> = Platform.OS === "ios" ? {
  regular: { fontFamily: "System", fontWeight: "400" },
  medium: { fontFamily: "System", fontWeight: "600" },
  bold: { fontFamily: "System", fontWeight: "700" },
} : {
  regular: { fontFamily: "IBMPlexSans_400Regular" },
  medium: { fontFamily: "IBMPlexSans_500Medium" },
  bold: { fontFamily: "IBMPlexSans_700Bold" },
};

// native lists are inset by this much, everything else on the screen lines up with them
const SCREEN_INSET = Platform.OS === "ios" ? 20 : 16;

type StyleSheetInterface = {
  fontRegular: TextStyle;
  fontMedium: TextStyle;
  fontBold: TextStyle;

  screenInset: ViewStyle;

  container: ViewStyle;
  infoContainer: ViewStyle;
  infoBoxOuter: ViewStyle;
  infoBoxOuterText: TextStyle;
  infoBoxInner: ViewStyle;
  infoBoxInnerContentView: ViewStyle;
  infoBoxInnerContentText: TextStyle;

  headlightStatusContainer: ViewStyle;
  headlightStatusSideContainer: ViewStyle;
  headlightStatusText: TextStyle;

  headlightStatusBarUnderlay: ViewStyle;
  headlightStatusBarOverlay: ViewStyle;

  contentContainer: ViewStyle;
  homeScreenConnectionButton: ViewStyle;
  homeScreenConnectionButtonText: TextStyle;
  homeScreenButtonsContainer: ViewStyle;
  labelHeader: TextStyle;
  mainLongButtonPressableContainer: ViewStyle;
  mainLongButtonPressableContainerPressed: ViewStyle;
  mainLongButtonPressableView: ViewStyle;
  mainLongButtonPressableText: TextStyle;
  mainLongButtonPressableIcon: ViewStyle;

  modalBackground: ViewStyle;
  modalSettingsContentContainer: ViewStyle;
  modalSettingsConfirmationHeader: TextStyle;
  modalSettingsConfirmationText: TextStyle;

  modalSettingsConfirmationButtonContainer: ViewStyle;
  modalSettingsConfirmationButton: ViewStyle;
  modalSettingsConfirmationButtonPressed: ViewStyle;
  modalSettingsConfirmationButtonDisabled: ViewStyle;
  modalSettingsConfirmationButtonText: TextStyle;

  subSettingHeaderText: TextStyle;

  tooltipContainer: ViewStyle;
  tooltipContainerText: TextStyle;
  tooltipContainerView: ViewStyle;
  tooltipText: TextStyle;

  rangeSliderButtonsView: ViewStyle;

  waveTextEntry: ViewStyle | TextStyle;
  text: TextStyle;

  defaultCommandSectionContainer: ViewStyle;
  commandSectionHeader: ViewStyle | TextStyle;
  commandRowContainer: ViewStyle;
  commandColContainer: ViewStyle;
  commandButton: ViewStyle;
  commandButtonText: TextStyle;


  infoFooterContainer: ViewStyle;
  infoFooterText: TextStyle
  modalContentContainer: ViewStyle;
  modalHeaderContainer: ViewStyle;
  modalHeaderClose: ViewStyle;
  modalHeaderText: TextStyle;
  modalViewText: TextStyle;

  listRow: ViewStyle;
  listRowFirst: ViewStyle;
  listRowLast: ViewStyle;
  listRowText: TextStyle;

  buttonActionPressable: ViewStyle;
  buttonActionPressableView: ViewStyle;
  buttonActionPressableText: TextStyle;
}

export type ThemeContextType = {
  update: (name: keyof typeof ColorTheme.themeNames) => void;
  setTheme: (theme: keyof typeof ColorTheme.themeNames) => Promise<void>;
  reset: () => Promise<void>;
  refreshTheme: () => void;
  theme: StyleSheetInterface;
  colorTheme: ThemeColors;
  themeName: keyof typeof ColorTheme.themeNames;
};

const defaultName: keyof typeof ColorTheme.themeNames = "britishRacingGreen";

export const ThemeContext = createContext<ThemeContextType | null>(null);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [themeName, setThemeName] = useState<keyof typeof ColorTheme.themeNames>(defaultName);
  const [isLoading, setIsLoading] = useState(true);
  const insets = useSafeAreaInsets();

  const colorTheme = useMemo<ThemeColors>(() => ColorTheme[themeName], [themeName]);

  const theme = useMemo<StyleSheetInterface>(
    () => createThemeStyles(colorTheme, insets),
    [colorTheme, insets.top, insets.bottom, insets.left, insets.right],
  );

  useEffect(() => {
    try {
      const storedTheme = ThemeStore.getStoredTheme();
      if (storedTheme && storedTheme in ColorTheme.themeNames) {
        setThemeName(storedTheme);
      }
    } catch (error) {
      console.error("Failed to load theme:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const applyIconForTheme = useCallback((targetTheme: keyof typeof ColorTheme.themeNames) => {
    const iconName = ICON_NAME_BY_THEME[targetTheme];
    try {
      setAppIcon(iconName as any);
    } catch (error) {
      console.warn("Failed to set app icon:", error);
    }
  }, []);

  const refresh = useCallback(() => {
    const storedTheme = ThemeStore.getStoredTheme();
    setThemeName(storedTheme);
  }, []);

  const update = useCallback((name: keyof typeof ColorTheme.themeNames) => {
    setThemeName(name);
  }, []);

  const setTheme = useCallback(async (theme: keyof typeof ColorTheme.themeNames) => {
    setThemeName(theme);
    ThemeStore.setTheme(theme);
    applyIconForTheme(theme);
  }, [applyIconForTheme]);

  const reset = useCallback(async () => {
    update(defaultName);
    ThemeStore.reset();
    applyIconForTheme(defaultName);
  }, [update, applyIconForTheme]);

  const value: ThemeContextType = useMemo(() => ({
    colorTheme,
    themeName,
    theme,
    reset,
    refreshTheme: refresh,
    setTheme,
    update,
  }), [
    colorTheme,
    themeName,
    theme,
    reset,
    refresh,
    setTheme,
    update,
  ]);

  if (isLoading) return null;

  return <ThemeContext.Provider value={value}>
    {children}
  </ThemeContext.Provider>
}

function createThemeStyles(themeColors: ThemeColors, insets: EdgeInsets) {
  return StyleSheet.create<StyleSheetInterface>({
    fontRegular: FONTS.regular,
    fontMedium: FONTS.medium,
    fontBold: FONTS.bold,
    screenInset: {
      paddingLeft: SCREEN_INSET,
      paddingRight: SCREEN_INSET,
    },
    container: {
      backgroundColor: themeColors.backgroundPrimaryColor,
      height: "100%",
      padding: 15,
      paddingBottom: 15 + insets.bottom,
      paddingLeft: 15 + insets.left,
      paddingRight: 15 + insets.right,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      rowGap: 18,
    },
    infoContainer: {
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "flex-start",
      width: "100%",
      rowGap: 15,
    },
    infoBoxOuter: {
      alignItems: "center",
      justifyContent: "flex-start",
      rowGap: 5
    },
    infoBoxOuterText: {
      color: themeColors.headerTextColor,
      fontFamily: "IBMPlexSans_700Bold",
      fontSize: 19,
      textAlign: "left",
      minWidth: "100%",
    },
    infoBoxInner: {
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "flex-start",
      width: "100%",
      backgroundColor: themeColors.backgroundSecondaryColor,
      borderRadius: 5,
      padding: 15,
      paddingVertical: 8,
      rowGap: 4
    },
    infoBoxInnerContentView: {
      display: "flex",
      flexDirection: "row",
      alignContent: "center",
      justifyContent: "space-between",
      width: "100%",
    },
    infoBoxInnerContentText: {
      color: themeColors.headerTextColor,
      opacity: 1,
      fontFamily: "IBMPlexSans_500Medium",
      fontSize: 17
    },
    headlightStatusContainer: {
      width: "100%",
      flexDirection: "row",
      justifyContent: "space-around",
      alignItems: "center",
    },
    headlightStatusSideContainer: {
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      rowGap: 10,
      width: "40%"
    },
    headlightStatusText: {
      color: themeColors.textColor,
      fontSize: 18,
      fontFamily: "IBMPlexSans_400Regular",
      marginBottom: 4,
    },
    headlightStatusBarUnderlay: {
      height: 8,
      width: "100%",
      backgroundColor: themeColors.disabledButtonColor,
      borderRadius: 4,
      overflow: "hidden",
    },
    headlightStatusBarOverlay: {
      height: "100%",
      backgroundColor: themeColors.buttonColor,
    },

    text: {
      color: themeColors.textColor,
      fontFamily: "IBMPlexSans_300Light",
      fontSize: 16,
      textAlign: "center",
    },
    contentContainer: {
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "flex-start",
      rowGap: 30,
      width: "100%",
    },
    homeScreenConnectionButton: {
      backgroundColor: themeColors.backgroundSecondaryColor,
      display: "flex",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      padding: 15,
      paddingVertical: 12,
      borderRadius: 7,
      width: "67.5%"
    },
    homeScreenConnectionButtonText: {
      color: themeColors.headerTextColor,
      fontSize: 15,
      fontFamily: "IBMPlexSans_500Medium",
    },
    homeScreenButtonsContainer: {
      display: "flex",
      alignItems: "center",
      justifyContent: "flex-start",
      width: "100%",
      rowGap: 13,
    },
    labelHeader: {
      alignSelf: "flex-start",
      textAlign: "left",
      color: themeColors.headerTextColor,
      fontFamily: "IBMPlexSans_700Bold",
      fontSize: 19
    },
    mainLongButtonPressableContainer: {
      backgroundColor: themeColors.backgroundSecondaryColor,
      width: "100%",
      padding: 5,
      paddingVertical: 12,
      display: "flex",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      borderRadius: 8,
    },
    mainLongButtonPressableContainerPressed: {
      backgroundColor: themeColors.buttonColor,
      width: "100%",
      padding: 5,
      paddingVertical: 12,
      display: "flex",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      borderRadius: 8,
    },
    mainLongButtonPressableView: {
      display: "flex",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      columnGap: 10,
      marginLeft: 10,
    },
    mainLongButtonPressableText: {
      color: themeColors.headerTextColor,
      fontWeight: "600",
      fontSize: 17,
      fontFamily: "IBMPlexSans_500Medium",
    },
    mainLongButtonPressableIcon: { marginRight: 10 },


    modalBackground: {
      width: "100%",
      height: "100%",
      backgroundColor: "rgba(0, 0, 0, 0.3)",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
    },
    modalSettingsContentContainer: {
      backgroundColor: themeColors.backgroundPrimaryColor,
      width: "70%",
      shadowColor: "black",
      shadowOffset: { height: 2, width: 2 },
      shadowOpacity: 1,
      shadowRadius: 5,
      boxShadow: "black",
      elevation: 2,
      borderRadius: 10,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      rowGap: 10,
      padding: 15,
    },
    modalSettingsConfirmationHeader: {
      fontSize: 20,
      textAlign: "center",
      color: themeColors.headerTextColor,
      fontFamily: "IBMPlexSans_700Bold",
    },
    modalSettingsConfirmationText: {
      fontSize: 16,
      textAlign: "center",
      color: themeColors.textColor,
      fontFamily: "IBMPlexSans_500Medium",
    },
    modalSettingsConfirmationButtonContainer: {
      width: "100%",
      display: "flex",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-evenly",
    },
    modalSettingsConfirmationButton: {
      backgroundColor: themeColors.backgroundSecondaryColor,
      width: "auto",
      padding: 15,
      paddingVertical: 5,
      display: "flex",
      flexDirection: "row",
      alignItems: "center",
      columnGap: 10,
      justifyContent: "center",
      borderRadius: 8,
    },
    modalSettingsConfirmationButtonDisabled: {
      backgroundColor: themeColors.disabledButtonColor,
      width: "auto",
      padding: 15,
      paddingVertical: 5,
      display: "flex",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-evenly",
      columnGap: 10,
      borderRadius: 8,
    },
    modalSettingsConfirmationButtonPressed: {
      backgroundColor: themeColors.buttonColor,
      width: "auto",
      padding: 15,
      paddingVertical: 5,
      display: "flex",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-evenly",
      columnGap: 10,
      borderRadius: 8,
    },
    modalSettingsConfirmationButtonText: {
      color: themeColors.textColor,
      fontSize: 20,
      fontFamily: "IBMPlexSans_500Medium",
      marginBottom: 2,
    },
    subSettingHeaderText: {
      fontSize: 25,
      fontFamily: "IBMPlexSans_700Bold",
      color: themeColors.headerTextColor,
      // width: "50%",
      marginRight: 4,
    },
    tooltipContainer: {
      backgroundColor: themeColors.backgroundSecondaryColor,
      borderRadius: 7
    },
    tooltipContainerText: {
      color: themeColors.textColor,
      textAlign: "left",
      ...FONTS.regular,
    },
    tooltipContainerView: {
      display: "flex",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      alignSelf: "flex-start",
      columnGap: 6,
    },
    tooltipText: {
      color: themeColors.headerTextColor,
      ...FONTS.medium,
      fontSize: 16,
      flexShrink: 1,
    },
    rangeSliderButtonsView: {
      display: "flex",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-evenly",
      width: "100%"
    },
    waveTextEntry: {
      backgroundColor: themeColors.backgroundPrimaryColor,
      borderColor: themeColors.backgroundSecondaryColor,
      borderWidth: 2,
      borderRadius: 4,
      height: 40,
      width: "40%",
      color: themeColors.textColor,
      fontWeight: "400",
      fontSize: 16
    },
    defaultCommandSectionContainer: {
      width: "100%",
      display: "flex",
      flexDirection: "column",
      justifyContent: "center",
      alignItems: "center",
      rowGap: 10
    },
    commandSectionHeader: {
      color: themeColors.headerTextColor,
      textAlign: "left",
      width: "100%",
      marginLeft: 15,
      fontSize: 25,
      fontFamily: "IBMPlexSans_700Bold"
    },
    commandRowContainer: {
      display: "flex",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      columnGap: 12,
    },
    commandColContainer: {
      display: "flex",
      flexDirection: "column",
      width: "30%",
      rowGap: 12,
    },
    commandButton: {
      width: "100%",
      height: 43,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 5,
    },
    commandButtonText: {
      fontSize: 18,
      color: themeColors.buttonTextColor,
      fontFamily: "IBMPlexSans_500Medium"
      // fontWeight: 500,
    },
    infoFooterContainer: {
      width: "100%",
      height: 30,
      display: "flex",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      // backgroundColor: "rgba(0,0,0,0.1)",
      position: "absolute",
      // margin: 10,
      columnGap: 4,
      bottom: 0,
    },
    infoFooterText: {
      color: themeColors.textColor,
      fontSize: 12,
      display: "flex",
      flexDirection: "row",
      justifyContent: "center",
      alignItems: "center",
      fontFamily: "IBMPlexSans_400Regular",
    },
    modalContentContainer: {
      backgroundColor: themeColors.backgroundPrimaryColor,
      width: "95%",
      shadowColor: "black",
      shadowOffset: { height: 2, width: 2 },
      shadowOpacity: 1,
      shadowRadius: 5,
      // minHeight: 200,
      boxShadow: "black",
      elevation: 2,
      borderRadius: 10,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      rowGap: 20,
      padding: 15,
    },
    modalHeaderContainer: {
      display: "flex",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      columnGap: 10,
      width: "100%"
    },
    modalHeaderClose: {
      display: "flex",
      flexDirection: "row",
      alignItems: "center",
      columnGap: 6,
      // width: "100%"
    },
    modalHeaderText: {
      color: themeColors.headerTextColor,
      fontSize: 16.5,
      fontFamily: "IBMPlexSans_700Bold",
    },
    modalViewText: {
      fontFamily: "IBMPlexSans_700Bold",
      fontSize: 17,
      color: themeColors.textColor,
      textAlign: "center",
      marginVertical: 15,
    },
    listRow: {
      display: "flex",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      width: "100%",
      height: 56,
      paddingHorizontal: 16,
      overflow: "hidden",
      backgroundColor: themeColors.backgroundSecondaryColor,
      borderColor: `${themeColors.textColor}26`,
      borderTopWidth: StyleSheet.hairlineWidth,
    },
    listRowFirst: {
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      borderTopWidth: 0,
    },
    listRowLast: {
      borderBottomLeftRadius: 20,
      borderBottomRightRadius: 20,
    },
    listRowText: {
      color: themeColors.headerTextColor,
      fontSize: 16,
    },
    buttonActionPressable: {
      display: "flex",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-evenly",
      columnGap: 10,
      marginRight: 12
    },
    buttonActionPressableView: {
      display: "flex",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-evenly",
      columnGap: 8
    },
    buttonActionPressableText: {
      fontFamily: "IBMPlexSans_500Medium",
      fontSize: 14,
    }
  })
}
