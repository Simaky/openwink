import { useEffect, useState } from "react";
import { ActivityIndicator, ImageSourcePropType, Platform, Pressable, StatusBar, View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createNativeBottomTabNavigator } from '@react-navigation/bottom-tabs/unstable';
import { SafeAreaView } from 'react-native-screens/experimental';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getFocusedRouteNameFromRoute } from '@react-navigation/native';
import { Text } from "@react-navigation/elements";
import Ionicons from "@expo/vector-icons/Ionicons";
import { GlassView } from "expo-glass-effect";
import { useMaterialColors } from "@expo/ui/jetpack-compose";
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

function DeviceStatus() {
  const { colorTheme } = useColorTheme();
  const { isConnecting, isScanning, isConnected } = useBleConnection();

  return (
    <View style={{ width: 24, height: 24, alignItems: "center", justifyContent: "center" }}>
      {
        isConnected ? (
          <Ionicons name="wifi-outline" color="#367024" size={20} />
        ) : (isConnecting || isScanning) ? (
          <ActivityIndicator color={colorTheme.headerTextColor} />
        ) : (
          <Ionicons name="cloud-offline-outline" color="#b3b3b3" size={21} />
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
        // the stack draws the header so push and pop stay in one navigation bar
        headerShown: false,
        tabBarActiveTintColor: Platform.OS === "ios" ? colorTheme.buttonColor : colorTheme.headerTextColor,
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

  // compose snackbar colours on android, a glass banner on ios
  const toastColors = useMaterialColors({ colorScheme: themeName === "crystalWhite" ? "light" : "dark", seedColor: colorTheme.buttonColor });

  const toastConfig: ToastConfig = {
    error: (props) => Platform.OS === "ios" ? (
      <GlassView glassEffectStyle="regular" colorScheme={themeName === "crystalWhite" ? "light" : "dark"} style={{ width: "92%", borderRadius: 26 }}>
        <BaseToast
          {...props}
          renderLeadingIcon={() => <Ionicons name="close-circle" size={24} color={colorTheme.warning} style={{ alignSelf: "center", marginLeft: 16 }} />}
          text1Style={{ fontSize: 15, fontWeight: "600", color: colorTheme.headerTextColor }}
          text2Style={{ fontSize: 13, color: colorTheme.textColor }}
          text2NumberOfLines={4}
          style={{ width: "100%", height: "auto", paddingVertical: 10, borderLeftWidth: 0, backgroundColor: "transparent", shadowOpacity: 0, elevation: 0 }}
        />
      </GlassView>
    ) : (
      <BaseToast
        {...props}
        text1Style={{ fontSize: 14, fontWeight: "500", color: toastColors.inverseOnSurface }}
        text2Style={{ fontSize: 14, color: toastColors.inverseOnSurface }}
        text2NumberOfLines={4}
        contentContainerStyle={{ paddingHorizontal: 16 }}
        style={{ width: "92%", height: "auto", paddingVertical: 6, borderLeftWidth: 0, borderRadius: 4, backgroundColor: toastColors.inverseSurface, elevation: 6 }}
      />
    ),
    success: (props) => Platform.OS === "ios" ? (
      <GlassView glassEffectStyle="regular" colorScheme={themeName === "crystalWhite" ? "light" : "dark"} style={{ width: "92%", borderRadius: 26 }}>
        <BaseToast
          {...props}
          renderLeadingIcon={() => <Ionicons name="checkmark-circle" size={24} color={"#367024"} style={{ alignSelf: "center", marginLeft: 16 }} />}
          text1Style={{ fontSize: 15, fontWeight: "600", color: colorTheme.headerTextColor }}
          text2Style={{ fontSize: 13, color: colorTheme.textColor }}
          text2NumberOfLines={4}
          style={{ width: "100%", height: "auto", paddingVertical: 10, borderLeftWidth: 0, backgroundColor: "transparent", shadowOpacity: 0, elevation: 0 }}
        />
      </GlassView>
    ) : (
      <BaseToast
        {...props}
        text1Style={{ fontSize: 14, fontWeight: "500", color: toastColors.inverseOnSurface }}
        text2Style={{ fontSize: 14, color: toastColors.inverseOnSurface }}
        text2NumberOfLines={4}
        contentContainerStyle={{ paddingHorizontal: 16 }}
        style={{ width: "92%", height: "auto", paddingVertical: 6, borderLeftWidth: 0, borderRadius: 4, backgroundColor: toastColors.inverseSurface, elevation: 6 }}
      />
    ),
    info: (props) => Platform.OS === "ios" ? (
      <GlassView glassEffectStyle="regular" colorScheme={themeName === "crystalWhite" ? "light" : "dark"} style={{ width: "92%", borderRadius: 26 }}>
        <BaseToast
          {...props}
          renderLeadingIcon={() => <Ionicons name="information-circle" size={24} color={colorTheme.headerTextColor} style={{ alignSelf: "center", marginLeft: 16 }} />}
          text1Style={{ fontSize: 15, fontWeight: "600", color: colorTheme.headerTextColor }}
          text2Style={{ fontSize: 13, color: colorTheme.textColor }}
          text2NumberOfLines={4}
          style={{ width: "100%", height: "auto", paddingVertical: 10, borderLeftWidth: 0, backgroundColor: "transparent", shadowOpacity: 0, elevation: 0 }}
        />
      </GlassView>
    ) : (
      <BaseToast
        {...props}
        text1Style={{ fontSize: 14, fontWeight: "500", color: toastColors.inverseOnSurface }}
        text2Style={{ fontSize: 14, color: toastColors.inverseOnSurface }}
        text2NumberOfLines={4}
        contentContainerStyle={{ paddingHorizontal: 16 }}
        style={{ width: "92%", height: "auto", paddingVertical: 6, borderLeftWidth: 0, borderRadius: 4, backgroundColor: toastColors.inverseSurface, elevation: 6 }}
      />
    ),
    update: (props: ToastConfigParams<{
      downloadAction: () => void;
    }>) => (
      <GlassView
        glassEffectStyle={Platform.OS === "ios" ? "regular" : "none"}
        colorScheme={themeName === "crystalWhite" ? "light" : "dark"}
        style={{
          borderRadius: Platform.OS === "ios" ? 26 : 4,
          backgroundColor: Platform.OS === "ios" ? undefined : toastColors.inverseSurface,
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
        <Text style={{
          fontWeight: "500",
          color: Platform.OS === "ios" ? colorTheme.headerTextColor : toastColors.inverseOnSurface,
          fontSize: Platform.OS === "ios" ? 15 : 14
        }}>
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
                <Ionicons name="download-outline" size={20} color={pressed ? colorTheme.buttonColor : Platform.OS === "ios" ? colorTheme.textColor : toastColors.inversePrimary} />
              )
            }
          </Pressable>


          <Pressable
            hitSlop={10}
            onPress={() => Toast.hide()}
          >
            {
              ({ pressed }) => (
                <Ionicons name="close-outline" size={22} color={pressed ? colorTheme.buttonColor : Platform.OS === "ios" ? colorTheme.textColor : toastColors.inversePrimary} />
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

  return (
    <>
      <Stack.Navigator screenOptions={({ route }) => ({
        animation: "slide_from_right",
        animationDuration: 100,
        headerStyle: { backgroundColor: colorTheme.backgroundPrimaryColor },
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
            headerLargeTitleEnabled: true,
            // opaque, a translucent bar minimizes on scroll on ios 27 and the title disappears
            headerTransparent: false,
            headerLargeStyle: { backgroundColor: colorTheme.backgroundPrimaryColor },
            headerLargeTitleShadowVisible: false,
            headerRight: () => <FlyinMiataLogoLongSVG />,
            unstable_headerRightItems: () => [{ type: "custom", element: <FlyinMiataLogoLongSVG />, hidesSharedBackground: true }],
          })}
        />
        <Stack.Screen name="Theme" component={AppTheme} options={{ title: "App Theme" }} />
        <Stack.Screen name="Info" component={Information} options={{ title: "System Info" }} />
        <Stack.Screen name="TermsOfUse" component={TermsOfUse} options={{ title: "Terms of Use" }} />

        <Stack.Screen name="CreateCustomCommands" component={CreateCustomCommand} options={{ title: "View Commands" }} />
        <Stack.Screen name="CustomCommands" component={CustomCommands} options={{ title: "Run Custom", headerRight: () => <DeviceStatus />, headerRightBackgroundVisible: false }} />
        <Stack.Screen name="StandardCommands" component={StandardCommands} options={{ title: "Commands", headerRight: () => <DeviceStatus />, headerRightBackgroundVisible: false }} />

        <Stack.Screen name="ModuleSettings" component={ModuleSettings} options={{ title: "Module Settings", headerRight: () => <DeviceStatus />, headerRightBackgroundVisible: false }} />
        <Stack.Screen name="WaveDelaySettings" component={WaveDelaySettings} options={{ title: "Wave Settings", headerRight: () => <DeviceStatus />, headerRightBackgroundVisible: false }} />
        <Stack.Screen name="SleepyEyeSettings" component={SleepyEyeSettings} options={{ title: "Sleepy Settings", headerRight: () => <DeviceStatus />, headerRightBackgroundVisible: false }} />
        <Stack.Screen name="CustomWinkButton" component={CustomWinkButton} options={{ title: "Customize Retractor", headerRight: () => <DeviceStatus />, headerRightBackgroundVisible: false }} />
        <Stack.Screen name="SettingsProfiles" component={SystemProfiles} options={{ title: "Profiles" }} />
        <Stack.Screen name="AuxButtons" component={AuxButtons} options={{ title: "Auxiliary Buttons", headerRight: () => <DeviceStatus />, headerRightBackgroundVisible: false }} />
        <Stack.Screen name="Debugger" component={Debugger} options={{ title: "Debugger", headerRight: () => <DeviceStatus />, headerRightBackgroundVisible: false }} />

      </Stack.Navigator>

      <Toast
        config={toastConfig}
        position={Platform.OS === "ios" ? "top" : "bottom"}
        topOffset={insets.top + 8}
        bottomOffset={insets.bottom + 96}
      />
    </>
  )
}

