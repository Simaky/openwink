import { useEffect, useState } from "react";
import { ActivityIndicator, Appearance, ImageSourcePropType, Linking, Platform, Pressable, StatusBar, View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createNativeBottomTabNavigator } from '@react-navigation/bottom-tabs/unstable';
import { SafeAreaView } from 'react-native-screens/experimental';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DefaultTheme, getFocusedRouteNameFromRoute, ThemeProvider } from '@react-navigation/native';
import { Text } from "@react-navigation/elements";
import Ionicons from "@expo/vector-icons/Ionicons";
import { GlassView } from "expo-glass-effect";
import LinearGradient from "react-native-linear-gradient";
import { SymbolView } from "expo-symbols";
import { useColorTheme } from "./hooks/useColorTheme";

import {
  AppTheme,
  CreateCustomCommand,
  CustomCommands,
  Home,
  HowToUse,
  Information,
  ModuleSettings,
  Settings,
  TermsOfUse,
  StandardCommands,
  CustomWinkButton,
  WaveDelaySettings,
  SleepyEyeSettings,
  SystemProfiles,
  AuxButtons,
  Debugger,
} from "./Pages";
import Toast, { BaseToast, ToastConfig, ToastConfigParams } from "react-native-toast-message";
import { useBleConnection } from "./Providers/BleConnectionProvider";
import { FlyinMiataLogoLongSVG } from "./Components/SVG";

// temp until product page exists
const FM_PRODUCT_URL = "https://flyinmiata.com/";

const Tab = createNativeBottomTabNavigator();

const withStatusBar = (Component: React.FC) => {
  return (props: any) => {
    const { themeName, colorTheme } = useColorTheme();
    return (
      <SafeAreaView edges={{ bottom: Platform.OS === "android" }} style={{ flex: 1, backgroundColor: colorTheme.backgroundPrimaryColor }}>
        <StatusBar barStyle={themeName === "crystalWhite" ? 'dark-content' : 'light-content'} />
        <Component {...props} />
      </SafeAreaView>
    );
  };
};

// made once so the tabs dont remount when the theme changes
const HomeTab = withStatusBar(Home);
const HelpTab = withStatusBar(HowToUse);
const SettingsTab = withStatusBar(Settings);

// full page lists scroll under the ios bar
const TRANSPARENT_HEADERS = ["Theme", "Info", "TermsOfUse", "ModuleSettings", "CustomWinkButton", "AuxButtons"];

function DeviceStatus() {
  const { colorTheme } = useColorTheme();
  const { isConnecting, isScanning, isConnected } = useBleConnection();

  return (
    <View style={{ width: 24, height: 24, alignItems: "center", justifyContent: "center" }}>
      {
        isConnected ? (
          Platform.OS === "ios" ? <SymbolView name="wifi" tintColor={colorTheme.headerTextColor} size={22} /> : <Ionicons name="wifi-outline" color="#367024" size={20} />
        ) : (isConnecting || isScanning) ? (
          <ActivityIndicator color={colorTheme.headerTextColor} />
        ) : (
          Platform.OS === "ios" ? <SymbolView name="wifi.slash" tintColor={`${colorTheme.textColor}99`} size={22} /> : <Ionicons name="cloud-offline-outline" color="#b3b3b3" size={21} />
        )
      }
    </View>
  );
}


function BottomTabs() {
  const { colorTheme } = useColorTheme();
  const [androidIcons, setAndroidIcons] = useState([] as ImageSourcePropType[]);

  useEffect(() => {
    if (Platform.OS !== "android") return;
    Promise.all([
      Ionicons.getImageSource("home-outline", 24, colorTheme.headerTextColor),
      Ionicons.getImageSource("help-circle-outline", 24, colorTheme.headerTextColor),
      Ionicons.getImageSource("settings-outline", 24, colorTheme.headerTextColor),
    ]).then((icons) => setAndroidIcons(icons as ImageSourcePropType[]));
  }, []);

  // wait for android icons so the tabs dont mount twice
  if (Platform.OS === "android" && androidIcons.length < 1) return null;

  return (

    <Tab.Navigator
      initialRouteName="Home"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colorTheme.headerTextColor,
        tabBarInactiveTintColor: colorTheme.bottomTabsTextColor,
        tabBarActiveIndicatorColor: `${colorTheme.buttonColor}80`,
        tabBarStyle: { backgroundColor: colorTheme.bottomTabsBackground },
        tabBarLabelVisibilityMode: "selected",
      }}
    >
      <Tab.Screen
        name='Home'
        component={HomeTab}
        options={{
          tabBarIcon: Platform.OS === "ios"
            ? ({ focused }) => ({ type: "sfSymbol", name: focused ? "house.fill" : "house" })
            : { type: "image", source: androidIcons[0] },
        }}
      />
      <Tab.Screen
        name='Help'
        component={HelpTab}
        options={{
          tabBarIcon: Platform.OS === "ios"
            ? ({ focused }) => ({ type: "sfSymbol", name: focused ? "questionmark.circle.fill" : "questionmark.circle" })
            : { type: "image", source: androidIcons[1] },
        }}
      />
      <Tab.Screen
        name='Settings'
        component={SettingsTab}
        options={{
          tabBarIcon: Platform.OS === "ios"
            ? ({ focused }) => ({ type: "sfSymbol", name: focused ? "gearshape.fill" : "gearshape" })
            : { type: "image", source: androidIcons[2] },
        }}
      />
    </Tab.Navigator>
  )
}

const Stack = createNativeStackNavigator();

export function AppNavigator() {

  const { theme, colorTheme, themeName } = useColorTheme();
  const insets = useSafeAreaInsets();

  const toastConfig: ToastConfig = {
    error: (props) => Platform.OS === "ios" ? (
      <GlassView glassEffectStyle="regular" colorScheme={themeName === "crystalWhite" ? "light" : "dark"} style={{ width: "92%", borderRadius: 26 }}>
        <BaseToast
          {...props}
          renderLeadingIcon={() => <SymbolView name="xmark.circle.fill" size={24} tintColor={colorTheme.warning} style={{ alignSelf: "center", marginLeft: 16 }} />}
          text1Style={{ fontSize: 15, fontWeight: "600", color: colorTheme.headerTextColor }}
          text2Style={{ fontSize: 13, color: colorTheme.textColor }}
          text2NumberOfLines={4}
          style={{ width: "100%", height: "auto", paddingVertical: 10, borderLeftWidth: 0, backgroundColor: "transparent", shadowOpacity: 0, elevation: 0 }}
        />
      </GlassView>
    ) : (
      <BaseToast
        {...props}
        text1Style={{ fontSize: 14, fontWeight: "500", color: colorTheme.backgroundPrimaryColor }}
        text2Style={{ fontSize: 14, color: colorTheme.backgroundPrimaryColor }}
        text2NumberOfLines={4}
        contentContainerStyle={{ paddingHorizontal: 16 }}
        style={{ width: "92%", height: "auto", paddingVertical: 6, borderLeftWidth: 0, borderRadius: 4, backgroundColor: colorTheme.headerTextColor, elevation: 6 }}
      />
    ),
    success: (props) => Platform.OS === "ios" ? (
      <GlassView glassEffectStyle="regular" colorScheme={themeName === "crystalWhite" ? "light" : "dark"} style={{ width: "92%", borderRadius: 26 }}>
        <BaseToast
          {...props}
          renderLeadingIcon={() => <SymbolView name="checkmark.circle.fill" size={24} tintColor={"#367024"} style={{ alignSelf: "center", marginLeft: 16 }} />}
          text1Style={{ fontSize: 15, fontWeight: "600", color: colorTheme.headerTextColor }}
          text2Style={{ fontSize: 13, color: colorTheme.textColor }}
          text2NumberOfLines={4}
          style={{ width: "100%", height: "auto", paddingVertical: 10, borderLeftWidth: 0, backgroundColor: "transparent", shadowOpacity: 0, elevation: 0 }}
        />
      </GlassView>
    ) : (
      <BaseToast
        {...props}
        text1Style={{ fontSize: 14, fontWeight: "500", color: colorTheme.backgroundPrimaryColor }}
        text2Style={{ fontSize: 14, color: colorTheme.backgroundPrimaryColor }}
        text2NumberOfLines={4}
        contentContainerStyle={{ paddingHorizontal: 16 }}
        style={{ width: "92%", height: "auto", paddingVertical: 6, borderLeftWidth: 0, borderRadius: 4, backgroundColor: colorTheme.headerTextColor, elevation: 6 }}
      />
    ),
    info: (props) => Platform.OS === "ios" ? (
      <GlassView glassEffectStyle="regular" colorScheme={themeName === "crystalWhite" ? "light" : "dark"} style={{ width: "92%", borderRadius: 26 }}>
        <BaseToast
          {...props}
          renderLeadingIcon={() => <SymbolView name="info.circle.fill" size={24} tintColor={colorTheme.headerTextColor} style={{ alignSelf: "center", marginLeft: 16 }} />}
          text1Style={{ fontSize: 15, fontWeight: "600", color: colorTheme.headerTextColor }}
          text2Style={{ fontSize: 13, color: colorTheme.textColor }}
          text2NumberOfLines={4}
          style={{ width: "100%", height: "auto", paddingVertical: 10, borderLeftWidth: 0, backgroundColor: "transparent", shadowOpacity: 0, elevation: 0 }}
        />
      </GlassView>
    ) : (
      <BaseToast
        {...props}
        text1Style={{ fontSize: 14, fontWeight: "500", color: colorTheme.backgroundPrimaryColor }}
        text2Style={{ fontSize: 14, color: colorTheme.backgroundPrimaryColor }}
        text2NumberOfLines={4}
        contentContainerStyle={{ paddingHorizontal: 16 }}
        style={{ width: "92%", height: "auto", paddingVertical: 6, borderLeftWidth: 0, borderRadius: 4, backgroundColor: colorTheme.headerTextColor, elevation: 6 }}
      />
    ),
    update: (props: ToastConfigParams<{
      downloadAction: () => void;
      closeAction?: () => void;
    }>) => (
      <GlassView
        glassEffectStyle={Platform.OS === "ios" ? "regular" : "none"}
        colorScheme={themeName === "crystalWhite" ? "light" : "dark"}
        style={{
          borderRadius: Platform.OS === "ios" ? 26 : 4,
          backgroundColor: Platform.OS === "ios" ? undefined : colorTheme.headerTextColor,
          elevation: Platform.OS === "ios" ? 0 : 6,
          height: "auto",
          paddingVertical: 10,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          width: "92%",
          // columnGap: 20,
          paddingHorizontal: 16
        }}
      >
        <Text
          onPress={Platform.OS === "ios" ? () => { Toast.hide(); props.props.downloadAction() } : undefined}
          style={{
            fontWeight: "500",
            color: Platform.OS === "ios" ? colorTheme.headerTextColor : colorTheme.backgroundPrimaryColor,
            fontSize: Platform.OS === "ios" ? 15 : 14,
            flex: Platform.OS === "ios" ? 1 : undefined,
          }}
        >
          {props.text2}
        </Text>

        <View style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          columnGap: 15,
        }}>

          <Pressable
            hitSlop={10}
            onPress={() => { Toast.hide(); props.props.downloadAction() }}
          >
            {
              ({ pressed }) => (
                Platform.OS === "ios" ?
                  <SymbolView name="square.and.arrow.down" size={20} tintColor={pressed ? colorTheme.buttonColor : colorTheme.textColor} />
                  : <Ionicons name="download-outline" size={20} color={pressed ? colorTheme.buttonColor : colorTheme.backgroundPrimaryColor} />
              )
            }
          </Pressable>


          <Pressable
            hitSlop={10}
            onPress={() => { Toast.hide(); props.props.closeAction?.() }}
          >
            {
              ({ pressed }) => (
                Platform.OS === "ios" ?
                  <SymbolView name="xmark" size={16} tintColor={pressed ? colorTheme.buttonColor : colorTheme.textColor} />
                  : <Ionicons name="close-outline" size={22} color={pressed ? colorTheme.buttonColor : colorTheme.backgroundPrimaryColor} />
              )
            }
          </Pressable>

        </View>
      </GlassView>
    )
  }

  const { disconnect: disconnectFromModule } = useBleConnection();
  useEffect(() => {
    return () => { disconnectFromModule() };
  }, []);

  // sheets, popovers and alerts follow the window, not the host they come from
  useEffect(() => {
    if (Platform.OS === "ios") Appearance.setColorScheme(themeName === "crystalWhite" ? "light" : "dark");
  }, [themeName]);

  return (
    <ThemeProvider value={Platform.OS === "ios" ? { ...DefaultTheme, dark: themeName !== "crystalWhite", colors: { ...DefaultTheme.colors, background: colorTheme.backgroundPrimaryColor } } : DefaultTheme}>
      <Stack.Navigator screenOptions={({ route }) => ({
        animation: Platform.OS === "ios" ? "default" : "slide_from_right",
        animationDuration: 100,
        headerBackButtonDisplayMode: "minimal",
        headerTransparent: Platform.OS === "ios" && TRANSPARENT_HEADERS.includes(route.name),
        headerStyle: { backgroundColor: Platform.OS === "ios" && TRANSPARENT_HEADERS.includes(route.name) ? "transparent" : colorTheme.backgroundPrimaryColor },
        headerTitleStyle: { color: colorTheme.headerTextColor },
        headerTintColor: colorTheme.headerTextColor,
        headerShadowVisible: false,
        //@ts-ignore
        headerBackTitle: route.params?.backHumanReadable || route.params?.back,
      })}>

        <Stack.Screen
          name="MainTabs"
          component={BottomTabs}
          options={({ route }) => ({
            title: getFocusedRouteNameFromRoute(route) ?? "Home",
            // hiding the bar here makes it jump on every push and swipe back
            headerTransparent: Platform.OS === "ios",
            headerStyle: { backgroundColor: Platform.OS === "ios" ? "transparent" : colorTheme.backgroundPrimaryColor },
            headerTitle: Platform.OS === "ios" ? "" : undefined,
            headerBackground: Platform.OS === "ios" ? () => (
              <LinearGradient
                style={{ flex: 1 }}
                colors={[colorTheme.backgroundPrimaryColor, `${colorTheme.backgroundPrimaryColor}F2`, `${colorTheme.backgroundPrimaryColor}00`]}
                locations={[0, 0.85, 1]}
              />
            ) : undefined,
            headerRight: () => (
              <Pressable hitSlop={10} onPress={() => Linking.openURL(FM_PRODUCT_URL)}>
                {
                  ({ pressed }) => (
                    <FlyinMiataLogoLongSVG pressed={pressed} pressColor="#334fb4" />
                  )
                }
              </Pressable>
            ),
            headerRightBackgroundVisible: false,
          })}
        />
        <Stack.Screen name="Theme" component={AppTheme} options={{ title: "Application Theme" }} />
        <Stack.Screen name="Info" component={Information} options={{ title: "System Information" }} />
        <Stack.Screen name="TermsOfUse" component={TermsOfUse} options={{ title: "Terms of Use" }} />

        <Stack.Screen name="CreateCustomCommands" component={CreateCustomCommand} options={{ title: "Create Custom Commands" }} />
        <Stack.Screen name="CustomCommands" component={CustomCommands} options={{ title: "Custom Commands", headerRight: () => <DeviceStatus />, headerRightBackgroundVisible: false }} />
        <Stack.Screen name="StandardCommands" component={StandardCommands} options={{ title: "Default Commands", headerRight: () => <DeviceStatus />, headerRightBackgroundVisible: false }} />

        <Stack.Screen name="ModuleSettings" component={ModuleSettings} options={{ title: "Module Settings", headerRight: () => <DeviceStatus />, headerRightBackgroundVisible: false }} />
        <Stack.Screen name="WaveDelaySettings" component={WaveDelaySettings} options={{ title: "Wave Delay Settings", headerRight: () => <DeviceStatus />, headerRightBackgroundVisible: false }} />
        <Stack.Screen name="SleepyEyeSettings" component={SleepyEyeSettings} options={{ title: "Sleepy Eye Settings", headerRight: () => <DeviceStatus />, headerRightBackgroundVisible: false }} />
        <Stack.Screen name="CustomWinkButton" component={CustomWinkButton} options={{ title: "Customize Button Actions", headerRight: () => <DeviceStatus />, headerRightBackgroundVisible: false }} />
        <Stack.Screen name="SettingsProfiles" component={SystemProfiles} options={{ title: "System Profiles" }} />
        <Stack.Screen name="AuxButtons" component={AuxButtons} options={{ title: "Auxiliary Buttons", headerRight: () => <DeviceStatus />, headerRightBackgroundVisible: false }} />
        <Stack.Screen name="Debugger" component={Debugger} options={{ title: "Debugger", headerRight: () => <DeviceStatus />, headerRightBackgroundVisible: false }} />

      </Stack.Navigator>

      <Toast
        config={toastConfig}
        position="bottom"
        bottomOffset={insets.bottom + 96}
      />
    </ThemeProvider>
  )
}

