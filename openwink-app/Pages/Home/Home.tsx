import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Platform } from "react-native"
import { useFocusEffect, useIsFocused, useNavigation, useRoute } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";
import IonIcons from "@expo/vector-icons/Ionicons";
import Octicons from "@react-native-vector-icons/octicons";
import { FieldGroup, Host, ListItem, RNHostView } from "@expo/ui";
import { accessibilityRemoveTraits, font, foregroundStyle, frame, listRowBackground, opacity, padding, scrollContentBackground, scrollEdgeEffectStyle, useScrollGeometryChange } from "@expo/ui/swift-ui/modifiers";
import { Image, ImageProps, Text as SwiftText } from "@expo/ui/swift-ui";
import Animated from "react-native-reanimated";

import { AutoConnectStore, CustomOEMButtonStore, CustomWaveStore, OnboardingStore, QuickLinksStore, SleepyEyeStore } from "../../Storage";

import {
  EditQuickLinksModal,
  QuickLink,
  ModuleUpdateModal,
  AppUpdateModal,
  PAGE_SYMBOLS,
} from "../../Components";
import { useColorTheme } from "../../hooks/useColorTheme";
import { useBleConnection } from "../../Providers/BleConnectionProvider";

import {
  useUpdateManager,
  useAppUpdateManager,
  ERROR_TYPE,
  UPDATE_STATUS,
} from "../../hooks/useUpdateManager";
import { useBleMonitor } from "../../Providers/BleMonitorProvider";
import { OTA } from "../../helper/Handlers/OTA";
import { Onboarding } from "../Onboarding/Onboarding";
import { UpdatingStatus } from "../../helper/Types";
import { useBleCommand } from "../../Providers/BleCommandProvider";

export function Home() {

  const navigate = useNavigation();
  const route = useRoute();
  const { colorTheme, themeName } = useColorTheme();
  const insets = useSafeAreaInsets();

  const isFocused = useIsFocused();
  const [titleCollapsed, setTitleCollapsed] = useState(false);
  const titleScroll = useScrollGeometryChange(({ contentOffsetY }) => setTitleCollapsed(contentOffsetY + insets.top > -14));

  useEffect(() => {
    if (Platform.OS !== "ios" || !isFocused) return;
    navigate.getParent()?.setOptions({
      headerTitle: () => (
        <Animated.Text
          accessibilityRole="header"
          accessibilityElementsHidden={!titleCollapsed}
          style={{ fontSize: 17, fontWeight: "600", color: colorTheme.headerTextColor, opacity: titleCollapsed ? 1 : 0, transitionProperty: "opacity", transitionDuration: 200 }}
        >
          Home
        </Animated.Text>
      ),
    });
  }, [titleCollapsed, isFocused, colorTheme]);

  const [appUpdateVisible, setAppUpdateVisible] = useState(false);
  const [moduleUpdateVisible, setModuleUpdateVisible] = useState(false);

  const [quickLinksModalVisible, setQuickLinksModalVisible] = useState(false);
  const [quickLinks, setQuickLinks] = useState(QuickLinksStore.getLinks());

  const [onboardingDone, setOnboardingDone] = useState(true);
  const appToastOpen = useRef(false);

  const { updateFirmwareVersion, updatingStatus } = useBleMonitor();

  const {
    disconnect: disconnectFromModule,
    isConnecting,
    device,
    isScanning,
    isConnected,
    requestPermissions,
    scanForModule,
  } = useBleConnection();

  const {
    setSleepyEyeValues,
    setOEMButtonStatus,
    updateButtonDelay,
    updateWaveDelayMulti,
  } = useBleCommand();

  const {
    updateStatus,
    updateData,
    error,
    checkUpdateAvailable,
    startUpdate,
  } = useUpdateManager();

  const {
    appUpdateStatus,
    appUpdateData,
    appUpdateError,
    checkAppUpdateAvailable,
    startAppUpdate,
  } = useAppUpdateManager();

  const closeAppUpdate = (showToast: boolean) => {
    setAppUpdateVisible(false);
    if (showToast)
      Toast.show({
        type: "success",
        text1: "Update Dismissed",
        text2: "App update dismissed. Consider updating soon.",
        autoHide: true,
        visibilityTime: 5000,
      });
  }

  const closeModuleUpdate = (showToast: boolean) => {
    setModuleUpdateVisible(false);
    if (showToast)
      Toast.show({
        type: "success",
        text1: "Update Dismissed",
        text2: "Firmware update dismissed. Consider updating soon.",
        autoHide: true,
        visibilityTime: 5000,
      });
  }

  const updateQuickLinks = (newQuickLinks: QuickLink[]) => {
    QuickLinksStore.setLinks(newQuickLinks);
    setQuickLinks(() => newQuickLinks);
  }
  const resetQuickLinks = () => {
    QuickLinksStore.reset();
    setQuickLinks(() => QuickLinksStore.getLinks());
  }

  const showAppUpdateToast = () => {
    appToastOpen.current = true;
    Toast.show({
      text2: "App Update Available",
      type: "update",
      props: {
        downloadAction: () => { setAppUpdateVisible(true); },
      },
      swipeable: false,
      autoHide: false,
      onHide: () => { appToastOpen.current = false; },
    });
  }

  const checkAppUpdate = useCallback(async () => {
    const available = await checkAppUpdateAvailable();
    if (available) showAppUpdateToast();
  }, [checkAppUpdateAvailable]);

  const installAppUpdate = async () => setAppUpdateVisible(true);

  const fetchModuleUpdate = useCallback(
    async () => {
      if (!isConnected) return console.log("No device connected");
      if (OTA.getUpdateInProgress()) return console.log("Update already in progress");

      const available = await checkUpdateAvailable();
      if (available) {
        Toast.show({
          // Custom toast with install buttons
          text2: "Firmware Update Available",
          type: "update",
          props: {
            downloadAction: () => { setModuleUpdateVisible(true); },
            // only one toast fits, so the app update one comes back after this one is closed
            closeAction: () => { if (appToastOpen.current) showAppUpdateToast(); },
          },
          swipeable: false,
          autoHide: false,
        });
      }
    }, [isConnected]
  )

  const installModuleUpdate = async () => setModuleUpdateVisible(true);

  const scanForDevice = async () => {
    const result = await requestPermissions();
    if (result) await scanForModule();
  }

  useEffect(() => {
    const onboardingCompleted = OnboardingStore.getStatus();

    if (!onboardingCompleted) {
      setTimeout(() => {
        setOnboardingDone(onboardingCompleted);
      }, 500);
      return () => { };
    }

    const autoConn = AutoConnectStore.get();
    if (autoConn && !isConnected) scanForDevice();
    (async () => {
      await checkAppUpdate();
    })();
  }, []);


  useEffect(() => {
    // setTimeout(() => {
    //   setSleepyEyeValues(SleepyEyeStore.get("left"), SleepyEyeStore.get("right"));
    //   setOEMButtonStatus(CustomOEMButtonStore.isEnabled() ? "enable" : "disable");
    //   updateButtonDelay(CustomOEMButtonStore.getDelay());
    //   updateWaveDelayMulti(CustomWaveStore.getMultiplier());
    //   console.log("Updating state values...");
    // }, 2500);

    (async () => {
      if (isConnected) await fetchModuleUpdate();
    })();
  }, [isConnected]);

  const rowBackground = Platform.OS === "ios" ? [listRowBackground(colorTheme.backgroundSecondaryColor)] : undefined;
  // list items are buttons on ios, voiceover should not announce plain status rows as such
  const statusRow = Platform.OS === "ios" ? [listRowBackground(colorTheme.backgroundSecondaryColor), accessibilityRemoveTraits(["isButton"])] : undefined;
  const rowColors = { containerColor: colorTheme.backgroundSecondaryColor };
  // ios wraps row icons itself, compose stretches them unless hosted
  const hostIcon = (icon: React.ReactElement<{ size: number; color: string }>, symbol?: ImageProps["systemName"]) => Platform.OS === "android" ?
    <RNHostView matchContents>{icon}</RNHostView>
    : symbol ? <Image systemName={symbol} size={icon.props.size - 3} color={icon.props.color} modifiers={[frame({ width: icon.props.size + 6, height: icon.props.size })]} /> : icon;
  // ios gets the system disclosure chevron
  const chevron = Platform.OS === "ios" ?
    <Image systemName="chevron.right" modifiers={[font({ textStyle: "footnote", weight: "semibold" }), foregroundStyle({ type: "hierarchical", style: "tertiary" })]} />
    : hostIcon(<IonIcons name="chevron-forward-outline" size={20} color={colorTheme.headerTextColor} />);

  return (
    <>
      <Host
        style={{ flex: 1 }}
        colorScheme={themeName === "crystalWhite" ? "light" : "dark"}
        seedColor={colorTheme.buttonColor}
      >
        <FieldGroup
          style={{ backgroundColor: colorTheme.backgroundPrimaryColor }}
          modifiers={Platform.OS === "ios" ? [scrollContentBackground("hidden"), scrollEdgeEffectStyle("soft", "top"), titleScroll!] : undefined}
        >

          <FieldGroup.Section>
            {
              Platform.OS === "ios" && (
                <FieldGroup.SectionHeader>
                  <SwiftText modifiers={[font({ textStyle: "largeTitle", weight: "bold" }), foregroundStyle(colorTheme.headerTextColor), padding({ leading: -20 }), opacity(titleCollapsed ? 0 : 1)]}>Home</SwiftText>
                </FieldGroup.SectionHeader>
              )
            }
            {
              isConnected ? (
                <ListItem
                  onPress={() => disconnectFromModule()}
                  supportingText={Platform.OS === "ios" ? <SwiftText modifiers={[foregroundStyle({ type: "hierarchical", style: "secondary" })]}>Tap to disconnect</SwiftText> : undefined}
                  trailing={hostIcon(<IonIcons name="checkmark-done-outline" size={20} color={colorTheme.headerTextColor} />, "checkmark")}
                  modifiers={rowBackground}
                  colors={rowColors}
                >
                  Connected to Module
                </ListItem>

              ) : (
                isScanning || isConnecting ? (
                  <ListItem
                    trailing={hostIcon(<ActivityIndicator color={colorTheme.headerTextColor} size="small" />)}
                    modifiers={statusRow}
                    colors={rowColors}
                  >
                    {`${isScanning ? "Scanning for" : "Connecting to"} Module`}
                  </ListItem>
                ) : (
                  <ListItem
                    onPress={() => scanForDevice()}
                    trailing={hostIcon(<IonIcons name="wifi-outline" size={20} color={colorTheme.headerTextColor} />, "wifi")}
                    modifiers={rowBackground}
                    colors={rowColors}
                  >
                    Scan for Wink Module
                  </ListItem>
                )
              )
            }
          </FieldGroup.Section>



          {/* COMMANDS */}
          <FieldGroup.Section title="Commands">

            {/* Standard Commands */}
            <ListItem
              //@ts-ignore
              onPress={() => navigate.navigate("StandardCommands", { back: route.name })}
              key={"StandardCommands"}
              leading={hostIcon(<IonIcons name="color-wand-outline" size={24} color={colorTheme.headerTextColor} />, "wand.and.stars")}
              trailing={chevron}
              modifiers={rowBackground}
              colors={rowColors}
            >
              Default Commands
            </ListItem>

            {/* Custom Commands */}
            <ListItem
              //@ts-ignore
              onPress={() => navigate.navigate("CustomCommands", { back: route.name })}
              key={"CustomCommands"}
              leading={hostIcon(<IonIcons name="sparkles-outline" size={24} color={colorTheme.headerTextColor} />, "sparkles")}
              trailing={chevron}
              modifiers={rowBackground}
              colors={rowColors}
            >
              Custom Commands
            </ListItem>

            {/* Create Custom Command */}
            <ListItem
              //@ts-ignore
              onPress={() => navigate.navigate("CreateCustomCommands", { back: route.name })}
              key={"CreateCustomCommands"}
              leading={hostIcon(<IonIcons name="construct-outline" size={24} color={colorTheme.headerTextColor} />, "hammer")}
              trailing={chevron}
              modifiers={rowBackground}
              colors={rowColors}
            >
              Create Custom Commands
            </ListItem>
          </FieldGroup.Section>

          {/* QUICK LINKS */}
          <FieldGroup.Section title="Quick Links">
            {
              quickLinks.length > 0 ?
                quickLinks.map((link) => (
                  <ListItem
                    key={link.title}
                    //@ts-ignore
                    onPress={() => navigate.navigate(link.navigation.page, { back: link.navigation.back, backHumanReadable: link.navigation.backHumanReadable })}
                    leading={hostIcon(<IonIcons name={link.icon as any} size={24} color={colorTheme.headerTextColor} />, PAGE_SYMBOLS[link.icon!])}
                    trailing={chevron}
                    modifiers={rowBackground}
                    colors={rowColors}
                  >
                    {link.title}
                  </ListItem>
                ))
                : <ListItem
                  modifiers={statusRow}
                  colors={rowColors}
                >
                  No Quick Links Selected
                </ListItem>
            }

            {/* EDIT Button */}
            <ListItem
              onPress={() => setQuickLinksModalVisible(true)}
              leading={hostIcon(<Octicons name="sliders" size={24} color={colorTheme.headerTextColor} />, "slider.horizontal.3")}
              modifiers={rowBackground}
              colors={rowColors}
            >
              Edit
            </ListItem>
          </FieldGroup.Section>




          {/* Status about app/module Updates + if update is available -> press = update */}
          <FieldGroup.Section title="Updates">

            {
              appUpdateError !== ERROR_TYPE.ERR_NONE ? (
                appUpdateError === ERROR_TYPE.ERR_TIMEOUT ? (
                  <ListItem
                    onPress={() => checkAppUpdate()}
                    trailing={hostIcon(<IonIcons name="alert-circle-outline" size={18} color={colorTheme.headerTextColor} />, "exclamationmark.circle")}
                    modifiers={rowBackground}
                    colors={rowColors}
                  >
                    Failed to Check for App Updates
                  </ListItem>
                ) : (
                  <ListItem
                    trailing={hostIcon(<IonIcons size={20} name="alert-circle-outline" color='#ff6b6b' />, "exclamationmark.circle")}
                    modifiers={statusRow}
                    colors={rowColors}
                  >
                    Failed to Install App Update
                  </ListItem>
                )
              ) : appUpdateStatus === UPDATE_STATUS.AVAILABLE ? (
                <ListItem
                  onPress={() => installAppUpdate()}
                  trailing={hostIcon(<IonIcons name="cloud-download-outline" size={18} color={colorTheme.headerTextColor} />, "icloud.and.arrow.down")}
                  modifiers={rowBackground}
                  colors={rowColors}
                >
                  Install App Update
                </ListItem>
              ) : appUpdateStatus === UPDATE_STATUS.UP_TO_DATE ? (
                <ListItem
                  onPress={() => checkAppUpdate()}
                  trailing={hostIcon(<IonIcons name="checkmark-done-outline" size={18} color={colorTheme.headerTextColor} />, "checkmark")}
                  modifiers={rowBackground}
                  colors={rowColors}
                >
                  App Is Up to Date
                </ListItem>
              ) : appUpdateStatus === UPDATE_STATUS.INSTALLING ? (
                <ListItem
                  trailing={hostIcon(<ActivityIndicator size={"small"} color={colorTheme.headerTextColor} />)}
                  modifiers={statusRow}
                  colors={rowColors}
                >
                  Installing App Update
                </ListItem>
              ) : appUpdateStatus === UPDATE_STATUS.FETCHING ? (
                <ListItem
                  trailing={hostIcon(<ActivityIndicator size={"small"} color={colorTheme.headerTextColor} />)}
                  modifiers={statusRow}
                  colors={rowColors}
                >
                  Checking for App Update
                </ListItem>
              ) : (
                <ListItem
                  onPress={() => checkAppUpdate()}
                  trailing={hostIcon(<IonIcons name="repeat-outline" size={20} color={colorTheme.headerTextColor} />, "arrow.clockwise")}
                  modifiers={rowBackground}
                  colors={rowColors}
                >
                  Check for App Update
                </ListItem>
              )
            }

            {
              // FIRST: Error Status should take priority
              error !== ERROR_TYPE.ERR_NONE ? (
                error === ERROR_TYPE.ERR_TIMEOUT ? (
                  // Specific case for timeout during fetch
                  <ListItem
                    onPress={() => { if (device !== null) fetchModuleUpdate() }}
                    trailing={hostIcon(<IonIcons name="alert-circle-outline" size={18} color={colorTheme.headerTextColor} />, "exclamationmark.circle")}
                    modifiers={rowBackground}
                    colors={rowColors}
                  >
                    Failed to Check for Module Updates
                  </ListItem>
                ) : (
                  <ListItem
                    trailing={hostIcon(<IonIcons size={20} name="alert-circle-outline" color='#ff6b6b' />, "exclamationmark.circle")}
                    modifiers={statusRow}
                    colors={rowColors}
                  >
                    Failed to Install Firmware
                  </ListItem>
                )
              ) : (updateStatus === UPDATE_STATUS.IDLE && !device) ? (
                <ListItem
                  trailing={hostIcon(<IonIcons size={18} name="cloud-offline-outline" color={colorTheme.textColor} />, "icloud.slash")}
                  modifiers={statusRow}
                  colors={rowColors}
                >
                  Connect to Wink Module for Updates
                </ListItem>
              ) : updateStatus === UPDATE_STATUS.AVAILABLE ? (
                <ListItem
                  onPress={() => installModuleUpdate()}
                  trailing={hostIcon(<IonIcons name="cloud-download-outline" size={18} color={colorTheme.headerTextColor} />, "icloud.and.arrow.down")}
                  modifiers={rowBackground}
                  colors={rowColors}
                >
                  Install Firmware Update
                </ListItem>
              ) : updateStatus === UPDATE_STATUS.UP_TO_DATE ? (
                <ListItem
                  onPress={() => checkUpdateAvailable()}
                  trailing={hostIcon(<IonIcons name="checkmark-done-outline" size={18} color={colorTheme.headerTextColor} />, "checkmark")}
                  modifiers={rowBackground}
                  colors={rowColors}
                >
                  Module Is Up to Date
                </ListItem>
              ) : updateStatus === UPDATE_STATUS.INSTALLING ? (
                <ListItem
                  trailing={hostIcon(<ActivityIndicator size={"small"} color={colorTheme.headerTextColor} />)}
                  modifiers={statusRow}
                  colors={rowColors}
                >
                  Installing Firmware Update
                </ListItem>
              ) : updateStatus === UPDATE_STATUS.FETCHING ? (
                <ListItem
                  trailing={hostIcon(<ActivityIndicator size={"small"} color={colorTheme.headerTextColor} />)}
                  modifiers={statusRow}
                  colors={rowColors}
                >
                  Checking for Module Update
                </ListItem>
              ) : updateStatus === UPDATE_STATUS.IDLE && isConnected ? (
                <ListItem
                  onPress={() => checkUpdateAvailable()}
                  trailing={hostIcon(<IonIcons name="repeat-outline" size={20} color={colorTheme.headerTextColor} />, "arrow.clockwise")}
                  modifiers={rowBackground}
                  colors={rowColors}
                >
                  Check for Module Update
                </ListItem>
              ) : (
                // UNKNOWN STATE: SHOULD NOT REACH
                <ListItem
                  trailing={hostIcon(<IonIcons size={18} name="cloud-offline-outline" color={colorTheme.textColor} />, "icloud.slash")}
                  modifiers={statusRow}
                  colors={rowColors}
                >
                  Unknown Status
                </ListItem>
              )
            }
          </FieldGroup.Section>

        </FieldGroup>

      </Host>


      <EditQuickLinksModal
        close={() => setQuickLinksModalVisible(false)}
        visible={quickLinksModalVisible}
        defaultLinks={QuickLinksStore.getDefaultLinks()}
        initialLinks={quickLinks}
        onUpdateLinks={(updatedLinks) => updateQuickLinks(updatedLinks)}
        resetToDefault={() => resetQuickLinks()}
      />

      <ModuleUpdateModal
        visible={moduleUpdateVisible}
        updateInfo={updateData}
        onRequestAppUpdate={appUpdateStatus === UPDATE_STATUS.AVAILABLE ? () => setAppUpdateVisible(true) : undefined}
        close={closeModuleUpdate}
      />

      <AppUpdateModal
        visible={appUpdateVisible}
        updateInfo={appUpdateData}
        updateStatus={appUpdateStatus}
        error={appUpdateError}
        startUpdate={startAppUpdate}
        onRequestModuleUpdate={updateStatus === UPDATE_STATUS.AVAILABLE ? () => setModuleUpdateVisible(true) : undefined}
        close={closeAppUpdate}
      />

      <Onboarding
        visible={!onboardingDone}
        completeOnboarding={() => {
          setOnboardingDone(true);
          OnboardingStore.complete();
        }}
      />
    </>
  );
}
