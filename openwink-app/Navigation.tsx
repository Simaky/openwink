import { useEffect, useState } from "react";
import { ActivityIndicator, ImageSourcePropType, Platform, Pressable, StatusBar, View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createNativeBottomTabNavigator } from '@react-navigation/bottom-tabs/unstable';
import { SafeAreaView } from 'react-native-screens/experimental';
import { Text } from "@react-navigation/elements";
import Ionicons from "@expo/vector-icons/Ionicons";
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

const withStatusBar = (Component: React.FC, backgroundColor: string) => {
  return (props: any) => {
    const { themeName } = useColorTheme();
    return (
      <SafeAreaView edges={{ bottom: Platform.OS === "android" }} style={{ flex: 1, backgroundColor }}>
        <StatusBar barStyle={themeName === "crystalWhite" ? 'dark-content' : 'light-content'} />
        <Component {...props} />
      </SafeAreaView>
    );
  };
};

function DeviceStatus() {
  const { colorTheme } = useColorTheme();
  const { isConnecting, isScanning, isConnected } = useBleConnection();

  return isConnected ? (
    <Ionicons name="wifi-outline" color="#367024" size={20} />
  ) : (isConnecting || isScanning) ? (
    <ActivityIndicator color={colorTheme.buttonColor} />
  ) : (
    <Ionicons name="cloud-offline-outline" color="#b3b3b3" size={21} />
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
        headerShown: true,
        headerLargeTitleEnabled: true,
        headerStyle: { backgroundColor: colorTheme.backgroundPrimaryColor },
        headerLargeStyle: { backgroundColor: colorTheme.backgroundPrimaryColor },
        headerTitleStyle: { color: colorTheme.headerTextColor },
        headerLargeTitleStyle: { color: colorTheme.headerTextColor },
        headerShadowVisible: false,
        headerLargeTitleShadowVisible: false,
        tabBarActiveTintColor: Platform.OS === "ios" ? colorTheme.buttonColor : colorTheme.headerTextColor,
        tabBarInactiveTintColor: colorTheme.bottomTabsTextColor,
        tabBarActiveIndicatorColor: `${colorTheme.buttonColor}80`,
        tabBarStyle: { backgroundColor: colorTheme.bottomTabsBackground },
        tabBarLabelVisibilityMode: "selected",
      }}
    >
      <Tab.Screen
        name='Home'
        component={withStatusBar(Home, colorTheme.backgroundPrimaryColor)}
        options={{
          tabBarIcon: Platform.OS === "ios"
            ? ({ focused }) => ({ type: "sfSymbol", name: focused ? "house.fill" : "house" })
            : { type: "image", source: androidIcons[0] },
          headerRight: () => <FlyinMiataLogoLongSVG />,
          unstable_headerRightItems: () => [{ type: "custom", element: <FlyinMiataLogoLongSVG />, hidesSharedBackground: true }],
        }}
      />
      <Tab.Screen
        name='Help'
        component={withStatusBar(HowToUse, colorTheme.backgroundPrimaryColor)}
        options={{
          tabBarIcon: Platform.OS === "ios"
            ? ({ focused }) => ({ type: "sfSymbol", name: focused ? "questionmark.circle.fill" : "questionmark.circle" })
            : { type: "image", source: androidIcons[1] },
          headerTransparent: false,
          headerRight: () => <FlyinMiataLogoLongSVG />,
          unstable_headerRightItems: () => [{ type: "custom", element: <FlyinMiataLogoLongSVG />, hidesSharedBackground: true }],
        }}
      />
      <Tab.Screen
        name='Settings'
        component={withStatusBar(Settings, colorTheme.backgroundPrimaryColor)}
        options={{
          tabBarIcon: Platform.OS === "ios"
            ? ({ focused }) => ({ type: "sfSymbol", name: focused ? "gearshape.fill" : "gearshape" })
            : { type: "image", source: androidIcons[2] },
          headerRight: () => <FlyinMiataLogoLongSVG />,
          unstable_headerRightItems: () => [{ type: "custom", element: <FlyinMiataLogoLongSVG />, hidesSharedBackground: true }],
        }}
      />
    </Tab.Navigator>
  )
}

const Stack = createNativeStackNavigator();

export function AppNavigator() {

  const { theme, colorTheme } = useColorTheme();

  const toastConfig: ToastConfig = {
    error: (props) => (
      <BaseToast
        {...props}
        text1Style={{
          fontFamily: "IBMPlexSans_700Bold",
          color: colorTheme.headerTextColor,
          fontSize: 17
        }}
        text2Style={{
          fontFamily: "IBMPlexSans_500Medium",
          color: colorTheme.textColor,
          fontSize: 13,
        }}
        text2NumberOfLines={4}
        style={{
          borderLeftColor: "red",
          height: "auto",
          paddingVertical: 10,
          backgroundColor: colorTheme.backgroundSecondaryColor,
        }}
      />
    ),
    success: (props) => (
      <BaseToast
        {...props}
        text1Style={{
          fontFamily: "IBMPlexSans_700Bold",
          color: colorTheme.headerTextColor,
          fontSize: 17
        }}
        text2Style={{
          fontFamily: "IBMPlexSans_500Medium",
          color: colorTheme.textColor,
          fontSize: 13,
        }}
        text2NumberOfLines={4}
        style={{
          borderLeftColor: "green",
          height: "auto",
          paddingVertical: 10,
          backgroundColor: colorTheme.backgroundSecondaryColor,
        }}
      />
    ),
    info: (props) => (
      <BaseToast
        {...props}
        text1Style={{
          fontFamily: "IBMPlexSans_700Bold",
          color: colorTheme.headerTextColor,
          fontSize: 17
        }}
        text2Style={{
          fontFamily: "IBMPlexSans_500Medium",
          color: colorTheme.textColor,
          fontSize: 13,
        }}
        text2NumberOfLines={4}
        style={{
          height: "auto",
          paddingVertical: 10,
          backgroundColor: colorTheme.backgroundSecondaryColor,
        }}
      />
    ),
    update: (props: ToastConfigParams<{
      downloadAction: () => void;
    }>) => (
      <View
        style={{
          borderLeftColor: "#43A5BE",
          borderRightColor: colorTheme.backgroundSecondaryColor,
          borderBottomColor: colorTheme.backgroundSecondaryColor,
          borderTopColor: colorTheme.backgroundSecondaryColor,
          borderWidth: 3,
          borderRadius: 5,
          backgroundColor: colorTheme.backgroundSecondaryColor,
          height: "auto",
          paddingVertical: 10,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          width: "75%",
          // columnGap: 20,
          paddingHorizontal: 10
        }}
      >
        <Text style={{
          fontFamily: "IBMPlexSans_500Medium",
          color: colorTheme.headerTextColor,
          fontSize: 14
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
                <Ionicons name="download-outline" size={20} color={pressed ? colorTheme.buttonColor : colorTheme.textColor} />
              )
            }
          </Pressable>


          <Pressable
            hitSlop={10}
            onPress={() => Toast.hide()}
          >
            {
              ({ pressed }) => (
                <Ionicons name="close-outline" size={22} color={pressed ? colorTheme.buttonColor : colorTheme.textColor} />
              )
            }
          </Pressable>

        </View>
      </View>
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

        <Stack.Screen name="MainTabs" component={BottomTabs} options={{ headerShown: false }} />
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

      <Toast config={toastConfig} />
    </>
  )
}

