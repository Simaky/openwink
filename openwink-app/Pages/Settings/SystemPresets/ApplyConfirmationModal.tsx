import { Platform } from "react-native";
import { useColorTheme } from "../../../hooks/useColorTheme";
import { ApplyType, SettingsPresetsStore } from "../../../Storage/SettingsPresetsStore";
import { useState } from "react";
import Toast from "react-native-toast-message";
import { ListItem, Switch, Text } from "@expo/ui";
import { clip, fillMaxWidth, Shapes } from "@expo/ui/jetpack-compose/modifiers";
import { background, font, foregroundStyle, padding, shapes } from "@expo/ui/swift-ui/modifiers";
import { Text as SwiftText } from "@expo/ui/swift-ui";
import { useBleConnection } from "../../../Providers/BleConnectionProvider";
import { useBleMonitor } from "../../../Providers/BleMonitorProvider";
import { getDevicePasskey } from "../../../helper/Functions";
import { SheetModal } from "../../../Components";

interface IApplyConfirmationModal {
  visible: boolean;
  close: () => void;
  presetName: string;
}

export const ApplyConfirmationModal = (props: IApplyConfirmationModal) => {

  const { colorTheme, refreshTheme } = useColorTheme();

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
    <SheetModal
      visible={props.visible}
      title={`Apply Profile '${props.presetName}'`}
      close={cancel}
      submitText="Apply Profile"
      submit={apply}
      padded
    >
      <ListItem
        trailing={<Switch value={applyAsNew} onValueChange={(isOn) => setApplyAsNew(isOn)} />}
        supportingText={Platform.OS === "android" ?
          <Text textStyle={{ fontSize: 14, color: `${colorTheme.textColor}99` }}>
            If enabled, applying the settings profile will apply the Bluetooth pairing info stored in the profile. This is useful when switching between profiles for different modules. If disabled, applying the settings profile will keep the current Bluetooth pairing info.
          </Text>
          : undefined
        }
        colors={{ containerColor: colorTheme.backgroundSecondaryColor }}
        modifiers={Platform.OS === "android" ? [fillMaxWidth(), clip(Shapes.RoundedCorner(16))] : [padding({ all: 16 }), background(colorTheme.backgroundSecondaryColor, shapes.roundedRectangle({ cornerRadius: 20 }))]}
      >
        Apply Pairing Info
      </ListItem>

      {
        Platform.OS === "ios" &&
        <SwiftText modifiers={[font({ textStyle: "footnote" }), foregroundStyle({ type: "hierarchical", style: "secondary" }), padding({ horizontal: 16 })]}>
          If enabled, applying the settings profile will apply the Bluetooth pairing info stored in the profile. This is useful when switching between profiles for different modules. If disabled, applying the settings profile will keep the current Bluetooth pairing info.
        </SwiftText>
      }
    </SheetModal>
  )
}