import { useEffect, useState } from "react";
import { Platform } from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import IonIcons from "@expo/vector-icons/Ionicons";
import Octicons from "@expo/vector-icons/Octicons";
import Toast from "react-native-toast-message";
import { FieldGroup, Host, ListItem, RNHostView, Switch, Text } from "@expo/ui";
import { font, foregroundStyle, frame, listRowBackground, scrollContentBackground } from "@expo/ui/swift-ui/modifiers";
import { Image, ImageProps } from "@expo/ui/swift-ui";

import {
  AutoConnectStore,
  AuxButtonStore,
  CustomButtonFrequencyStore,
  CustomCommandStore,
  CustomOEMButtonStore,
  CustomWaveStore,
  DeviceMACStore,
  FirmwareStore,
  HeadlightOrientationStore,
  OnboardingStore,
  QuickLinksStore,
  SleepyEyeStore
} from "../../../Storage";
import { ConfirmationModal, PAGE_SYMBOLS } from "../../../Components";
import { useColorTheme } from "../../../hooks/useColorTheme";
import { useBleConnection } from "../../../Providers/BleConnectionProvider";
import { useBleCommand } from "../../../Providers/BleCommandProvider";
import { useBleMonitor } from "../../../Providers/BleMonitorProvider";
import Storage from "../../../Storage/Storage";

const moduleSettingsData: Array<{
  pageName: string;
  pageSymbol: string;
  navigationName: string;
}> = [
    {
      pageName: "Wave Delay Settings",
      navigationName: "WaveDelaySettings",
      pageSymbol: "radio-outline",
    },
    {
      pageName: "Sleepy Eye Settings",
      navigationName: "SleepyEyeSettings",
      pageSymbol: "eye-outline"
    },
    {
      pageName: "Customize Button Actions",
      navigationName: "CustomWinkButton",
      pageSymbol: "speedometer-outline",
    },
    {
      pageName: "Customize Auxiliary Buttons",
      navigationName: "AuxButtons",
      pageSymbol: "flash-outline",
    },
    {
      pageName: "Module Debugger",
      navigationName: "Debugger",
      pageSymbol: "bug-outline",
    }
  ]

export function ModuleSettings() {

  const { colorTheme, themeName, reset } = useColorTheme();
  const navigate = useNavigation();

  const {
    manager,
    isScanning,
    isConnecting,
    isConnected,
    autoConnectEnabled,
    scanForModule,
    setAutoConnect,
    unpair,
  } = useBleConnection();

  const {
    leftRightSwapped,
    setFirmwareVersion,
    refreshMonitorStatus,
  } = useBleMonitor();

  const {
    enterDeepSleep,
    resetModule,
    swapLeftRight,
  } = useBleCommand();

  const route = useRoute();

  const [accordionOpen, setAccordionOpen] = useState(false);

  const [confirmationOpen, setConfirmationOpen] = useState(false);
  const [confirmationType, setConfirmationType] = useState<"sleep" | "delete" | "forget">("sleep");
  const [autoConnectOn, setAutoConnectOn] = useState(autoConnectEnabled);
  const [swapOn, setSwapOn] = useState(leftRightSwapped);

  useEffect(() => {
    setSwapOn(leftRightSwapped);
  }, [leftRightSwapped]);

  const deleteStoredModuleData = async () => {

    await resetModule();
    await unpair();
    setFirmwareVersion("");

    AutoConnectStore.disable();
    CustomCommandStore.deleteAll();
    CustomOEMButtonStore.removeAll();
    FirmwareStore.forgetFirmwareVersion();
    SleepyEyeStore.reset("both");
    CustomWaveStore.reset();
    QuickLinksStore.reset();
    CustomButtonFrequencyStore.reset();
    HeadlightOrientationStore.disable();
    OnboardingStore.reset();
    DeviceMACStore.forgetMAC();

    AuxButtonStore.reset();
    await refreshMonitorStatus();
    await reset();

    Toast.show({
      autoHide: true,
      visibilityTime: 8000,
      type: "success",
      text1: "Reset Successful",
      text2: "OpenWink Module successfully reset to factory defaults. All stored settings have been reset."
    });


    setConfirmationOpen(false);

  }

  const putModuleToSleep = async () => {
    if (!isConnected) return;
    const ok = await enterDeepSleep();

    if (ok) {
      Toast.show({
        autoHide: true,
        visibilityTime: 8000,
        type: "success",
        text1: "Sleep Successful",
        text2: "OpenWink Module successfully put into deep sleep. To wake the module, press the retractor button."
      });
    }

    setConfirmationOpen(false);
  }

  const forgetModulePairing = async () => {
    const unpairedOnModule = await unpair();

    if (unpairedOnModule) {
      Toast.show({
        autoHide: true,
        visibilityTime: 8000,
        type: "success",
        text1: "Unpair Successful",
        text2: "OpenWink Module successfully unpaired. Reconnect anytime to pair again.",
      });
    } else {
      Toast.show({
        autoHide: true,
        visibilityTime: 8000,
        type: "info",
        text1: "Removed From Phone Only",
        text2:
          "Module was not connected and still holds its pairing key. Press the retractor button 20x to reset the module before re-pairing.",
      });
    }

    setConfirmationOpen(false);
  }


  const togglePress = async (val: boolean) => {
    setAutoConnectOn(val);
    if (val) {
      AutoConnectStore.enable();
      setAutoConnect(true);
      if (!isConnected && !isConnecting && !isScanning) scanForModule();
    } else {
      AutoConnectStore.disable();
      setAutoConnect(false);
      if (isScanning) await manager.stopDeviceScan();
    }
  }

  const toggleSwap = async (val: boolean) => {
    setSwapOn(val);
    await swapLeftRight();
  }

  const confirmationBody = confirmationType === "sleep" ?
    "To wake the module, press the headlight retractor button." :
    confirmationType === "delete" ?
      "This action is irreversible. All saved settings will be erased." :
      "Connection information will be forgotten, and pairing must take place again.";
  const confirmationHeader = "Are you sure?";


  const rowBackground = Platform.OS === "ios" ? [listRowBackground(colorTheme.backgroundSecondaryColor)] : undefined;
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
          modifiers={Platform.OS === "ios" ? [scrollContentBackground("hidden")] : undefined}
        >
          <FieldGroup.Section>
            <ListItem
              leading={hostIcon(<IonIcons name="infinite-outline" size={24} color={colorTheme.headerTextColor} />, "infinity")}
              trailing={<Switch value={autoConnectOn} onValueChange={(isOn) => { togglePress(isOn) }} />}
              modifiers={rowBackground}
              colors={rowColors}
            >
              Auto Connect
            </ListItem>

            {/* Disable when no device connected */}
            <ListItem
              leading={hostIcon(<Octicons name="arrow-switch" size={24} color={colorTheme.headerTextColor} />, "arrow.left.arrow.right")}
              trailing={<Switch value={swapOn} disabled={!isConnected} onValueChange={(isOn) => { toggleSwap(isOn) }} />}
              modifiers={rowBackground}
              colors={rowColors}
            >
              Swap Left and Right
            </ListItem>

            <FieldGroup.SectionFooter>
              <Text textStyle={{ color: `${colorTheme.textColor}99` }}>
                {`When enabled, Left and Right reference is taken from outside the car, looking at the front.\nWhen disabled, Left and Right reference is taken from inside the cabin.\nCurrently, reference is from ${!swapOn ? "the cabin" : "outside"}.`}
              </Text>
            </FieldGroup.SectionFooter>
          </FieldGroup.Section>


          <FieldGroup.Section>
            {
              moduleSettingsData.map((val) => (
                <ListItem
                  // @ts-ignore
                  onPress={() => navigate.navigate(val.navigationName, { back: route.name, backHumanReadable: "Module Settings" })}
                  key={val.pageName}
                  leading={hostIcon(<IonIcons name={val.pageSymbol as any} size={24} color={colorTheme.headerTextColor} />, PAGE_SYMBOLS[val.pageSymbol])}
                  trailing={chevron}
                  modifiers={rowBackground}
                  colors={rowColors}
                >
                  {val.pageName}
                </ListItem>
              ))
            }


            {/* PUT MODULE TO SLEEP */}
            <ListItem
              onPress={() => {
                setConfirmationType("sleep");
                setConfirmationOpen(true);
              }}
              key={"Sleep"}
              leading={hostIcon(<IonIcons name="moon-outline" size={24} color={colorTheme.headerTextColor} />, "moon")}
              trailing={Platform.OS === "android" ? hostIcon(<IonIcons name="ellipsis-horizontal" size={20} color={colorTheme.headerTextColor} />) : undefined}
              modifiers={rowBackground}
              colors={rowColors}
            >
              Put Module to Sleep
            </ListItem>
          </FieldGroup.Section>

          {/* ADVANCED (DELETE DATA, FORGET MODULE) */}
          <FieldGroup.Section>
            {/* OPEN/CLOSE ACCORDIAN */}
            <ListItem
              onPress={() => setAccordionOpen(!accordionOpen)}
              key={"Accordion"}
              leading={hostIcon(<IonIcons name="alert-outline" size={24} color={colorTheme.headerTextColor} />, "exclamationmark.triangle")}
              trailing={Platform.OS === "ios" ?
                <Image systemName={accordionOpen ? "chevron.down" : "chevron.right"} modifiers={[font({ textStyle: "footnote", weight: "semibold" }), foregroundStyle({ type: "hierarchical", style: "tertiary" })]} />
                : hostIcon(<IonIcons name={accordionOpen ? "chevron-up-outline" : "chevron-down-outline"} size={20} color={colorTheme.headerTextColor} />)}
              modifiers={rowBackground}
              colors={rowColors}
            >
              Danger Zone
            </ListItem>

            {
              accordionOpen &&
              <>
                {/* FORGET MODULE */}
                <ListItem
                  onPress={() => {
                    setConfirmationType("forget");
                    setConfirmationOpen(true);
                  }}
                  key="Forget"
                  leading={hostIcon(<IonIcons name="reload" size={24} color={Platform.OS === "ios" ? colorTheme.warning : colorTheme.headerTextColor} />, "arrow.counterclockwise")}
                  trailing={Platform.OS === "android" ? hostIcon(<IonIcons name="ellipsis-horizontal" size={20} color={colorTheme.headerTextColor} />) : undefined}
                  modifiers={rowBackground}
                  colors={rowColors}
                >
                  <Text textStyle={Platform.OS === "ios" ? { color: colorTheme.warning } : undefined}>Forget Module</Text>
                </ListItem>

                {/* DELETE SETTINGS */}
                <ListItem
                  onPress={() => {
                    setConfirmationType("delete");
                    setConfirmationOpen(true);
                  }}
                  key="Delete"
                  leading={hostIcon(<IonIcons name="trash-outline" size={24} color={Platform.OS === "ios" ? colorTheme.warning : colorTheme.headerTextColor} />, "trash")}
                  trailing={Platform.OS === "android" ? hostIcon(<IonIcons name="ellipsis-horizontal" size={20} color={colorTheme.headerTextColor} />) : undefined}
                  modifiers={rowBackground}
                  colors={rowColors}
                >
                  <Text textStyle={Platform.OS === "ios" ? { color: colorTheme.warning } : undefined}>Delete Module Settings</Text>
                </ListItem>
              </>
            }

          </FieldGroup.Section>
        </FieldGroup>
      </Host>


      <ConfirmationModal
        visible={confirmationOpen}
        onRequestClose={() => setConfirmationOpen(false)}
        body={confirmationBody}
        header={confirmationHeader}
        cancelButton="Cancel"
        confirmButton={confirmationType === "sleep" ? "Put to Sleep" : confirmationType === "forget" ? "Forget Module" : "Delete Settings"}
        onConfirm={() => {
          if (confirmationType === "sleep") putModuleToSleep();
          else if (confirmationType === "forget") forgetModulePairing();
          else deleteStoredModuleData();
        }}
        animationType="fade"
        disableConfirmation={confirmationType === "sleep" && !isConnected}
      />

    </>
  )
}