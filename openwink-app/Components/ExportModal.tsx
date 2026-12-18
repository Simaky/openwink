import { Platform } from "react-native";
import { useColorTheme } from "../hooks/useColorTheme";
import IonIcons from "@expo/vector-icons/Ionicons";
import { useCallback, useEffect, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";
import { BottomSheet, Button, Column, FieldGroup, Host, ListItem, Switch, Text } from "@expo/ui";
import { Button as ComposeButton, FilledTonalButton } from "@expo/ui/jetpack-compose";
import { fillMaxWidth, weight } from "@expo/ui/jetpack-compose/modifiers";
import { buttonStyle, controlSize, frame, scrollContentBackground } from "@expo/ui/swift-ui/modifiers";
import { AutoConnectStore, AUX_ID, AuxButtonStore, CustomCommandStore, CustomOEMButtonStore, CustomWaveStore, DeviceMACStore, HeadlightOrientationStore, QuickLinksStore, SleepyEyeStore, ThemeStore } from "../Storage";
import { getDevicePasskey } from "../helper/Functions";
import { File, Paths } from "expo-file-system";
import * as FileSharing from "expo-sharing";
import * as DocumentPicker from "expo-document-picker";
import Toast from "react-native-toast-message";
import { SettingsPresetsStore } from "../Storage/SettingsPresetsStore";


interface IImportExportModal {
  visible: boolean;
  profile: string;
  close: () => void;
}

export type ExportSettingOptions = {
  pairing: boolean;
  customCommands: boolean;
  oemButtonConfig: boolean;
  auxButtonConfig: boolean;
  appTheme: boolean;
  waveDelayConfig: boolean;
  sleepyEyeConfig: boolean;
  autoConnection: boolean;
  quickLinkSettings: boolean;
  orientation: boolean;
}

const options: readonly {
  name: string;
  type: keyof ExportSettingOptions
  tooltipText?: string;
  defaultState: boolean;
}[] = [
    {
      name: "Pairing Information",
      type: "pairing",
      defaultState: false,
      tooltipText: "Pairing information will allow any phone with this configuration to connect to your module. Share with caution."
    },
    {
      name: "Custom Commands",
      type: "customCommands",
      defaultState: true,
    },
    {
      name: "OEM Button Configuration",
      type: "oemButtonConfig",
      defaultState: true,
    },
    {
      name: "Aux Button Configuration",
      type: "auxButtonConfig",
      defaultState: true,
    },
    {
      name: "Wave Settings",
      type: "waveDelayConfig",
      defaultState: true,
    },
    {
      name: "Sleepy Eye Settings",
      type: "sleepyEyeConfig",
      defaultState: true,
    },
    {
      name: "Auto Connect",
      type: "autoConnection",
      defaultState: true,
    },
    {
      name: "Left/Right Orientation",
      type: "orientation",
      defaultState: true,
    },
    {
      name: "App Theme",
      type: "appTheme",
      defaultState: true,
    },
    {
      name: "Quick Links",
      type: "quickLinkSettings",
      defaultState: true,
    }
  ];


export function ExportModal({
  visible,
  profile,
  close
}: IImportExportModal) {

  const { colorTheme, themeName } = useColorTheme();
  const [selectedSettings, setSelectedSettings] = useState({} as Partial<ExportSettingOptions>);

  useFocusEffect(useCallback(() => {
    // useFocusEffect()
    setSelectedSettings({});
    console.log
    for (const setting of options) {
      setSelectedSettings((prev) => (
        {
          ...prev,
          [setting.type]: setting.defaultState,
        }
      ))
    }
  }, [visible]));

  const toggleSwitch = useCallback((setting: keyof ExportSettingOptions, isOn: boolean) => {
    setSelectedSettings((prev) => {
      const next = {
        ...prev,
        [setting]: isOn,
      }
      return next;
    });
  }, []);

  const buildExportObject = useCallback(() => {
    const data: Partial<Record<(keyof ExportSettingOptions) | "profileName", any>> = {
      profileName: profile,
    };

    const preset = SettingsPresetsStore.getPreset(profile);

    if (selectedSettings.appTheme) {
      data.appTheme = preset ? preset.colorTheme : ThemeStore.getStoredTheme();
    }

    if (selectedSettings.autoConnection) {
      data.autoConnection = preset ? preset.autoConnect : AutoConnectStore.get();
    }

    if (selectedSettings.auxButtonConfig) {
      const auxSettings = preset?.auxBtnConfig
        ? {
          enabled: preset.auxBtnConfig.enabled,
          auxOne: {
            switchType: preset.auxBtnConfig.one.type,
            pressAction: preset.auxBtnConfig.one.action,
            actionLoop: preset.auxBtnConfig.one.loop,
          },
          auxTwo: {
            switchType: preset.auxBtnConfig.two.type,
            pressAction: preset.auxBtnConfig.two.action,
            actionLoop: preset.auxBtnConfig.two.loop,
          },
        }
        : {
          enabled: AuxButtonStore.getStatus(),
          auxOne: {
            switchType: AuxButtonStore.getAuxButtonType(AUX_ID.AUX1),
            pressAction: AuxButtonStore.getAuxButtonAction(AUX_ID.AUX1),
            actionLoop: AuxButtonStore.getAuxButtonLoop(AUX_ID.AUX1),
          },
          auxTwo: {
            switchType: AuxButtonStore.getAuxButtonType(AUX_ID.AUX2),
            pressAction: AuxButtonStore.getAuxButtonAction(AUX_ID.AUX2),
            actionLoop: AuxButtonStore.getAuxButtonLoop(AUX_ID.AUX2),
          }
        };
      data.auxButtonConfig = auxSettings;
    }

    if (selectedSettings.customCommands) {
      data.customCommands = preset?.customCommands ?? CustomCommandStore.getAll();
    }

    if (selectedSettings.oemButtonConfig) {
      const btnSettings = preset
        ? {
          enabled: preset.customOEMButtonEnabled,
          headlightBypassEnabled: preset.customOEMBypassEnabled,
          pressInterval: preset.customOEMButtonDelay,
          pressActions: preset.customOEMButtons,
        }
        : {
          enabled: CustomOEMButtonStore.isEnabled(),
          headlightBypassEnabled: CustomOEMButtonStore.isBypassEnabled(),
          pressInterval: CustomOEMButtonStore.getDelay(),
          pressActions: CustomOEMButtonStore.getAll(),
        };
      data.oemButtonConfig = btnSettings;
    }

    if (selectedSettings.orientation) {
      data.orientation = preset ? preset.headlightOrientation : HeadlightOrientationStore.getStatus();
    }

    if (selectedSettings.pairing) {
      const pairingInfo = {
        mac: preset?.deviceMAC ?? null,
        pairingKey: preset?.deviceUUID ?? null,
        firmwareVersion: preset?.firmwareVersion ?? "",
      }
      data.pairing = pairingInfo;
    }

    if (selectedSettings.sleepyEyeConfig) {
      data.sleepyEyeConfig = preset?.sleepyEye ?? {
        left: SleepyEyeStore.get("left"),
        right: SleepyEyeStore.get("right"),
      };
    }

    if (selectedSettings.waveDelayConfig) {
      data.waveDelayConfig = preset ? preset.customWaveMultiplier : CustomWaveStore.getMultiplier();
    }

    if (selectedSettings.quickLinkSettings)
      data.quickLinkSettings = preset?.quickLinks ?? QuickLinksStore.getLinks();

    return data;
  }, [selectedSettings, profile]);


  const exportSettings = async () => {
    const settingsData = buildExportObject();
    const stringified = JSON.stringify(settingsData, null, 2);

    const fileShareAvailable = await FileSharing.isAvailableAsync();
    if (fileShareAvailable) {
      try {
        const fileName = `${settingsData.profileName.trim().replace(/[?%*|:"<>\\/]/g, '').replace(/\s+/g, '_')}.json`;
        const file = new File(Paths.cache, fileName);
        file.writeSync(stringified);

        await FileSharing.shareAsync(file.uri, {
          mimeType: "application/json",
        });

        close();
      } catch (error) {
        console.error("Error exporting profile:", error);
        Toast.show({
          type: "error",
          text1: "Unable to Export",
          text2: "Something went wrong while trying to export your profile information.",
        });
      }
    } else {
      Toast.show({
        type: "error",
        text1: "Unable to Export",
        text2: "Something went wrong while trying to export your profile information.",
      });
    }

  }

  const canExport = Object.keys(selectedSettings).map((key) => selectedSettings[key as keyof ExportSettingOptions]).includes(true);

  return (
    <Host
      style={{ position: "absolute" }}
      colorScheme={themeName === "crystalWhite" ? "light" : "dark"}
      seedColor={colorTheme.buttonColor}
    >
      <BottomSheet
        isPresented={visible}
        onDismiss={close}
        snapPoints={Platform.OS === "android" ? ["full"] : ["half", "full"]}
        containerColor={Platform.OS === "android" ? colorTheme.backgroundPrimaryColor : undefined}
        contentPadding={0}
      >
        <Column spacing={8} style={{ paddingTop: Platform.OS === "ios" ? 24 : 0, paddingBottom: 24 }}>
          <Text
            style={{ paddingHorizontal: 16 }}
            textStyle={{ fontSize: 22, fontWeight: "700", color: colorTheme.headerTextColor }}
          >
            Export Configuration
          </Text>
          <Text style={{ paddingHorizontal: 16 }} textStyle={{ color: colorTheme.textColor }}>
            {`Exporting profile information for\n'${profile}'`}
          </Text>

          <FieldGroup
            style={{ backgroundColor: Platform.OS === "android" ? colorTheme.backgroundPrimaryColor : undefined }}
            modifiers={Platform.OS === "android" ? [weight(1)] : [scrollContentBackground("hidden")]}
          >
            <FieldGroup.Section>
              {
                options.map((option) => (
                  <ListItem
                    key={option.type}
                    trailing={<Switch value={selectedSettings[option.type] ? true : false} onValueChange={(isOn) => toggleSwitch(option.type, isOn)} />}
                    supportingText={option.tooltipText}
                    colors={{ containerColor: colorTheme.backgroundSecondaryColor }}
                  >
                    {option.name}
                  </ListItem>
                ))
              }
            </FieldGroup.Section>
          </FieldGroup>

          {
            Platform.OS === "android" ?
              <Column spacing={8} style={{ paddingHorizontal: 16 }}>
                <ComposeButton
                  modifiers={[fillMaxWidth()]}
                  enabled={canExport}
                  onClick={() => exportSettings()}
                  colors={{
                    containerColor: colorTheme.buttonColor,
                    contentColor: colorTheme.buttonTextColor,
                    disabledContainerColor: `${colorTheme.textColor}1F`,
                    disabledContentColor: `${colorTheme.textColor}61`,
                  }}
                >
                  <Text>Export</Text>
                </ComposeButton>
                <FilledTonalButton
                  modifiers={[fillMaxWidth()]}
                  onClick={close}
                  colors={{ containerColor: colorTheme.backgroundSecondaryColor, contentColor: colorTheme.headerTextColor }}
                >
                  <Text>Cancel</Text>
                </FilledTonalButton>
              </Column>
              : <Column spacing={8} style={{ paddingHorizontal: 16 }}>
                <Button modifiers={[buttonStyle("glassProminent"), controlSize("large")]} disabled={!canExport} onPress={() => exportSettings()}>
                  <Text modifiers={[frame({ maxWidth: Infinity })]}>Export</Text>
                </Button>
                <Button modifiers={[buttonStyle("glass"), controlSize("large")]} onPress={close}>
                  <Text modifiers={[frame({ maxWidth: Infinity })]}>Cancel</Text>
                </Button>
              </Column>
          }
        </Column>
      </BottomSheet>
    </Host>
  )
}