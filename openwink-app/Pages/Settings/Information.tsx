import { useCallback, useEffect, useMemo, useState } from "react";
import { ImageSourcePropType, Platform, Text, View } from "react-native";
import { Pressable as Press } from "react-native";
import { Pressable } from "react-native-gesture-handler";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import IonIcons from "@expo/vector-icons/Ionicons";
import { SymbolView } from "expo-symbols";
import * as Application from "expo-application";
import { FieldGroup, Host, ListItem, RNHostView } from "@expo/ui";
import { accessibilityRemoveTraits, accessibilityValue, buttonStyle, imageScale, labelStyle, listRowBackground, scrollContentBackground, tint } from "@expo/ui/swift-ui/modifiers";
import { Button as SwiftButton } from "@expo/ui/swift-ui";
import { Icon, IconButton } from "@expo/ui/jetpack-compose";

import { getDevicePasskey, getRunningAppVersion } from "../../helper/Functions";
import { CommandSequenceBottomSheet, ConfirmationModal } from "../../Components";
import {
  ColorTheme,
  countToEnglish,
  DefaultCommandValueEnglish,
  buttonBehaviorMap
} from "../../helper/Constants";
import { AutoConnectStore, AUX_SWITCH_TYPE, CustomCommandStore, CustomOEMButtonStore, CustomWaveStore, FirmwareStore, HeadlightOrientationStore, ORIENTATION, ThemeStore } from "../../Storage";
import { ButtonBehaviors, CommandOutput, CustomButtonAction, Presses } from "../../helper/Types";
import { useColorTheme } from "../../hooks/useColorTheme";
import { useBleMonitor } from "../../Providers/BleMonitorProvider";
import { useBleConnection } from "../../Providers/BleConnectionProvider";

export function Information() {

  const { colorTheme, themeName } = useColorTheme();

  const {
    isScanning,
    isConnecting,
    autoConnectEnabled,
    mac,
    isConnected,

  } = useBleConnection();

  const {
    firmwareVersion,
    leftStatus,
    rightStatus,
    oemCustomButtonEnabled,
    waveDelayMulti,
    buttonDelay,
    leftRightSwapped,
    leftMoveTime,
    rightMoveTime,
    headlightBypass,
    aux1Action,
    aux1Loop,
    aux1Type,
    aux2Action,
    aux2Loop,
    aux2Type,
    auxiliaryButtonsEnabled,
  } = useBleMonitor();

  const [displayedCommand, setDisplayedCommand] = useState(null as CommandOutput | null);

  const headlightStatus = (connected: boolean, status: number) => (
    connected ? (
      status === 1 ?
        "Up" :
        status === 0 ?
          "Down" :
          `${status * 100}%`
    ) : "Unavailable"
  );
  const connectionStatus = (scanning: boolean, connecting: boolean, connected: boolean) => (
    scanning ? "Scanning" : connecting ? "Connecting" : connected ? "Connected" : "Not Connected"
  );

  const pairingKey = getDevicePasskey();
  // const pairingKey = "Not Paired"
  const [showPairingKey, setShowPairingKey] = useState(false);

  const appInfo = {
    "Application Version": `v${getRunningAppVersion()}`,
    "Application Theme": ColorTheme.themeNames[themeName],
  };

  const deviceInfo = [
    { "Module ID": mac || "Not Paired" },
    { "Firmware Version": firmwareVersion ? `v${firmwareVersion}` : "Unknown" },
    { "Connection Status": connectionStatus(isScanning, isConnecting, isConnected) },
    { "Left Headlight Position": headlightStatus(isConnected, leftStatus) },
    { "Right Headlight Position": headlightStatus(isConnected, rightStatus) },
    { "Left Move Time": `${leftMoveTime} ms` },
    { "Right Move Time": `${rightMoveTime} ms` },
  ];

  const deviceSettings = [
    { "Auto Connect": autoConnectEnabled ? "Enabled" : "Disabled" },
    { "Headlight Perspective": leftRightSwapped ? "Outside" : "Driver" },
    { "Custom Retractor Button": oemCustomButtonEnabled ? "Enabled" : "Disabled" },
    { "Headlight Bypass": headlightBypass ? "Enabled" : "Disabled" },
    { "Wave Delay Interval": `${(((leftMoveTime + rightMoveTime) / 2) * waveDelayMulti).toFixed(0)} ms` },
    { "Press Interval": `${buttonDelay} ms` },
  ];

  const auxButtons = [
    { "Auxiliary Button Status": auxiliaryButtonsEnabled ? "Enabled" : "Disabled" },
  ]

  const auxButtonOne = [
    { "Button Action": typeof aux1Action === "string" ? aux1Action : (aux1Action.name || "Deleted Command") },
    { "Button Type": aux1Type === AUX_SWITCH_TYPE.LATCHING ? "Latching" : "Momentary" },
    { "Macro Looping": typeof aux1Action === "string" ? "N/A" : (aux1Loop ? "Enabled" : "Disabled") },
  ]

  const auxButtonTwo = [
    { "Button Action": typeof aux2Action === "string" ? aux2Action : (aux2Action.name || "Deleted Command") },
    { "Button Type": aux2Type === AUX_SWITCH_TYPE.LATCHING ? "Latching" : "Momentary" },
    { "Macro Looping": typeof aux2Action === "string" ? "N/A" : (aux2Loop ? "Enabled" : "Disabled") },
  ]

  const [rawButtonActions, setRawButtonActions] = useState([] as CustomButtonAction[]);
  const buttonActions = useMemo(() => rawButtonActions.sort((a, b) => a.presses - b.presses), [rawButtonActions]);

  const [customCommands, setCustomCommands] = useState([] as CommandOutput[]);
  const [ellipsisIcon, setEllipsisIcon] = useState(null as ImageSourcePropType | null);

  useEffect(() => {
    if (Platform.OS !== "android") return;
    IonIcons.getImageSource("ellipsis-horizontal", 25, colorTheme.textColor).then((icon) => setEllipsisIcon(icon as ImageSourcePropType));
  }, []);

  useFocusEffect(useCallback(() => {
    const actions = CustomOEMButtonStore.getAll();
    if (actions)
      setRawButtonActions(actions);
    else setRawButtonActions([]);

    const commands = CustomCommandStore.getAll();
    if (commands)
      setCustomCommands(commands);
    else setCustomCommands([]);
  }, []));

  const navigation = useNavigation();

  const rowBackground = Platform.OS === "ios" ? [listRowBackground(colorTheme.backgroundSecondaryColor)] : undefined;
  // list items are buttons on ios, voiceover should read plain rows as a label with its value
  const statusRow = (value: string) => Platform.OS === "ios" ? [listRowBackground(colorTheme.backgroundSecondaryColor), accessibilityRemoveTraits(["isButton"]), accessibilityValue(value)] : undefined;
  const rowColors = { containerColor: colorTheme.backgroundSecondaryColor };
  // ios wraps row icons itself, compose stretches them unless hosted
  const hostIcon = (icon: React.ReactElement) => Platform.OS === "android" ? <RNHostView matchContents>{icon}</RNHostView> : icon;
  const valueText = { color: `${colorTheme.headerTextColor}99`, fontSize: Platform.OS === "ios" ? 17 : 15, maxWidth: 190, textAlign: "right" as const };

  const infoRows = (data: Array<Record<string, any>>) => data.map((row) => Object.keys(row).map((key) => (
    <ListItem
      key={key}
      trailing={hostIcon(
        <Text numberOfLines={1} ellipsizeMode="middle" style={valueText}>
          {row[key]}
        </Text>
      )}
      modifiers={statusRow(`${row[key]}`)}
      colors={rowColors}
    >
      {key}
    </ListItem>
  )));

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
          <FieldGroup.Section title="App Info">
            <ListItem
              trailing={hostIcon(
                <View style={{ flexDirection: "row", alignItems: "center", columnGap: 12 }}>
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.6}
                    style={[valueText, { color: showPairingKey ? colorTheme.headerTextColor : Platform.OS === "ios" ? `${colorTheme.textColor}99` : colorTheme.disabledButtonColor }]}
                  >
                    {
                      pairingKey === "Not Paired" ? "Not Paired" : showPairingKey ? pairingKey : "[ Key Hidden ]"
                    }
                  </Text>
                  {
                    pairingKey !== "Not Paired" ? (
                      <Press hitSlop={15} onPress={() => setShowPairingKey(!showPairingKey)}>
                        {({ pressed }) => (
                          Platform.OS === "ios" ?
                            <SymbolView
                              tintColor={pressed ? colorTheme.buttonColor : showPairingKey ? colorTheme.headerTextColor : `${colorTheme.textColor}99`}
                              name={showPairingKey ? "eye.slash" : "eye"}
                              size={22}
                            />
                            : <IonIcons
                              color={pressed ? colorTheme.buttonColor : showPairingKey ? colorTheme.headerTextColor : colorTheme.disabledButtonColor}
                              name={showPairingKey ? "eye-off-outline" : "eye-outline"}
                              size={20}
                            />
                        )}
                      </Press>
                    ) : <></>
                  }
                </View>
              )}
              modifiers={rowBackground}
              colors={rowColors}
            >
              Pairing Key
            </ListItem>

            {infoRows([appInfo])}
          </FieldGroup.Section>

          {[
            { title: "Module Info", data: deviceInfo },
            { title: "Module Settings", data: deviceSettings },
          ].map((section) => (
            <FieldGroup.Section key={section.title} title={section.title}>
              {infoRows(section.data)}
            </FieldGroup.Section>
          ))}

          <FieldGroup.Section title="Button Quick Actions">
            <ListItem
              trailing={hostIcon(<Text style={valueText}>Default Behavior</Text>)}
              modifiers={statusRow("Default Behavior")}
              colors={rowColors}
            >
              Single Press
            </ListItem>

            {
              buttonActions.map(action => (
                <ListItem
                  key={countToEnglish[action.presses]}
                  trailing={hostIcon(
                    <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8, }}>
                      <Text numberOfLines={1} style={valueText}>
                        {
                          action.customCommand ?
                            (action.customCommand.name || "Deleted Command") :
                            action.behaviorHumanReadable
                        }
                      </Text>
                      {
                        action.customCommand ?
                          // TODO: Make pressable --> Open bottom drawer and show sequence
                          Platform.OS === "ios" ?
                            <SymbolView name="sparkles" size={18} tintColor={colorTheme.textColor} />
                            : <IonIcons name="sparkles-outline" size={18} color={colorTheme.textColor} />
                          : <></>
                      }

                      {
                        CustomOEMButtonStore.getLooping(action.presses) ?
                          Platform.OS === "ios" ?
                            <SymbolView name="infinity" size={18} tintColor={colorTheme.textColor} />
                            : <IonIcons name="infinite-outline" size={18} color={colorTheme.textColor} />
                          : <></>
                      }
                    </View>
                  )}
                  modifiers={statusRow(action.customCommand ? (action.customCommand.name || "Deleted Command") : `${action.behaviorHumanReadable}`)}
                  colors={rowColors}
                >
                  {countToEnglish[action.presses]}
                </ListItem>
              ))
            }
          </FieldGroup.Section>

          <FieldGroup.Section title="Auxiliary Button Settings">
            {infoRows(auxButtons)}
          </FieldGroup.Section>

          <FieldGroup.Section title="Auxiliary Button #1">
            {infoRows(auxButtonOne)}
          </FieldGroup.Section>

          <FieldGroup.Section title="Auxiliary Button #2">
            {infoRows(auxButtonTwo)}
          </FieldGroup.Section>

          {
            customCommands.length > 0 ?
              <FieldGroup.Section title="Custom Command Presets">
                {
                  customCommands.map(command => (
                    <ListItem
                      key={command.name}
                      supportingText={
                        command.command
                          ? command.command
                            .map(c =>
                              c.delay
                                ? `${c.delay} ms Delay`
                                : DefaultCommandValueEnglish[c.transmitValue! - 1]
                            )
                            .slice(0, 2)
                            .join(" → ")
                          : "Unknown Error"
                      }
                      trailing={
                        command.command ? (
                          Platform.OS === "ios" ?
                            <SwiftButton
                              label="Show Sequence"
                              systemImage="ellipsis"
                              onPress={() => { setDisplayedCommand(command); }}
                              modifiers={[labelStyle("iconOnly"), buttonStyle("borderless"), imageScale("large"), tint(colorTheme.textColor)]}
                            />
                            : ellipsisIcon &&
                            <IconButton onClick={() => { setDisplayedCommand(command); }}>
                              <Icon source={ellipsisIcon} tint={colorTheme.textColor} size={25} />
                            </IconButton>
                        ) : undefined
                      }
                      modifiers={rowBackground}
                      colors={rowColors}
                    >
                      {command.name}
                    </ListItem>
                  ))
                }
              </FieldGroup.Section>
              : <></>
          }
        </FieldGroup>
      </Host>

      <CommandSequenceBottomSheet
        visible={displayedCommand !== null}
        close={() => setDisplayedCommand(null)}
        command={displayedCommand!}
      />



    </>
  )
}