import { Platform } from "react-native";
import { useColorTheme } from "../../../hooks/useColorTheme";
import { ApplyType, SettingsPresetsStore } from "../../../Storage/SettingsPresetsStore";
import { useState } from "react";
import Toast from "react-native-toast-message";
import { BottomSheet, Button, Column, Host, ListItem, Switch, Text } from "@expo/ui";
import { Button as ComposeButton, FilledTonalButton } from "@expo/ui/jetpack-compose";
import { clip, fillMaxWidth, Shapes } from "@expo/ui/jetpack-compose/modifiers";
import { buttonStyle, controlSize, frame } from "@expo/ui/swift-ui/modifiers";
import { useBleConnection } from "../../../Providers/BleConnectionProvider";
import { useBleMonitor } from "../../../Providers/BleMonitorProvider";
import { getDevicePasskey } from "../../../helper/Functions";

interface IApplyConfirmationModal {
  visible: boolean;
  close: () => void;
  presetName: string;
}

export const ApplyConfirmationModal = (props: IApplyConfirmationModal) => {

  const { colorTheme, themeName, refreshTheme } = useColorTheme();

  const { updateProfile, disconnect, isConnected, mac, refreshConnection } = useBleConnection();
  const { refreshMonitorStatus } = useBleMonitor();

  const [applyAsNew, setApplyAsNew] = useState(false);

  const applyPreset = async (type: ApplyType) => {
    const preset = SettingsPresetsStore.getPreset(props.presetName);
    const previousPasskey = getDevicePasskey();
    SettingsPresetsStore.applyPreset(props.presetName, type);
    setApplyAsNew(false);

    refreshTheme(); // Refresh theme in case it was changed by the preset
    props.close();

    try {
      if (isConnected) {
        const isSwitchingDevice =
          type === ApplyType.AS_NEW_DEVICE &&
          Boolean(preset?.deviceUUID) &&
          (preset?.deviceUUID !== previousPasskey ||
            (Boolean(preset?.deviceMAC) && preset?.deviceMAC !== mac));

        if (isSwitchingDevice) {
          await disconnect(false);
        } else {
          await updateProfile();
        }
      }

      // Refresh related settings so they are displayed correctly in different pages.
      await refreshConnection();
      await refreshMonitorStatus();

      Toast.show({
        type: "success",
        text1: "Profile Applied",
        text2: `The profile '${props.presetName}' has been applied successfully.`,
        autoHide: true,
        visibilityTime: 5000,
      });
    } catch (e) {
      Toast.show({
        type: "error",
        text1: "Error Applying Profile",
        text2: `An error occurred while applying the profile '${props.presetName}'. Please try again.`,
        autoHide: true,
        visibilityTime: 5000,
      });
    }
  }

  const apply = () => applyPreset(applyAsNew ? ApplyType.AS_NEW_DEVICE : ApplyType.AS_OLD_DEVICE);
  const cancel = () => { setApplyAsNew(false); props.close(); };

  return (
    <Host
      style={{ position: "absolute" }}
      colorScheme={themeName === "crystalWhite" ? "light" : "dark"}
      seedColor={colorTheme.buttonColor}
    >
      <BottomSheet
        isPresented={props.visible}
        onDismiss={props.close}
        containerColor={Platform.OS === "android" ? colorTheme.backgroundPrimaryColor : undefined}
      >
        <Column spacing={16} style={{ paddingTop: Platform.OS === "ios" ? 8 : 0, paddingBottom: 24 }}>
          <Text textStyle={{ fontSize: 22, fontWeight: "700", color: colorTheme.headerTextColor }}>
            {`Apply Profile '${props.presetName}'`}
          </Text>

          <ListItem
            trailing={<Switch value={applyAsNew} onValueChange={(isOn) => setApplyAsNew(isOn)} />}
            supportingText={
              <Text textStyle={{ fontSize: 14, color: colorTheme.disabledButtonColor }}>
                If enabled, applying the settings profile will apply the Bluetooth pairing info stored in the profile. This is useful when switching between profiles for different modules. If disabled, applying the settings profile will keep the current Bluetooth pairing info.
              </Text>
            }
            colors={{ containerColor: colorTheme.backgroundSecondaryColor }}
            modifiers={Platform.OS === "android" ? [fillMaxWidth(), clip(Shapes.RoundedCorner(16))] : undefined}
          >
            Apply Pairing Info
          </ListItem>

          {
            Platform.OS === "android" ?
              <Column spacing={8}>
                <ComposeButton
                  modifiers={[fillMaxWidth()]}
                  onClick={apply}
                  colors={{ containerColor: colorTheme.buttonColor, contentColor: colorTheme.buttonTextColor }}
                >
                  <Text>Apply Profile</Text>
                </ComposeButton>
                <FilledTonalButton
                  modifiers={[fillMaxWidth()]}
                  onClick={cancel}
                  colors={{ containerColor: colorTheme.backgroundSecondaryColor, contentColor: colorTheme.headerTextColor }}
                >
                  <Text>Cancel</Text>
                </FilledTonalButton>
              </Column>
              : <Column spacing={8}>
                <Button modifiers={[buttonStyle("glassProminent"), controlSize("large")]} onPress={apply}>
                  <Text modifiers={[frame({ maxWidth: Infinity })]}>Apply Profile</Text>
                </Button>
                <Button modifiers={[buttonStyle("glass"), controlSize("large")]} onPress={cancel}>
                  <Text modifiers={[frame({ maxWidth: Infinity })]}>Cancel</Text>
                </Button>
              </Column>
          }
        </Column>
      </BottomSheet>
    </Host>
  )
}