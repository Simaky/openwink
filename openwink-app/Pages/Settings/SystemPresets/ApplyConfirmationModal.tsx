import { Platform } from "react-native";
import { useColorTheme } from "../../../hooks/useColorTheme";
import { ApplyType, SettingsPresetsStore } from "../../../Storage/SettingsPresetsStore";
import { useState } from "react";
import Toast from "react-native-toast-message";
import { BottomSheet, Button, Column, Host, ListItem, Switch, Text } from "@expo/ui";
import { Button as ComposeButton, FilledTonalButton } from "@expo/ui/jetpack-compose";
import { clip, fillMaxWidth, Shapes } from "@expo/ui/jetpack-compose/modifiers";
import { background, buttonBorderShape, buttonStyle, controlSize, font, foregroundStyle, frame, labelStyle, padding, shapes, tint } from "@expo/ui/swift-ui/modifiers";
import { Button as SwiftButton, HStack, Spacer, Text as SwiftText } from "@expo/ui/swift-ui";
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
        containerColor={colorTheme.backgroundPrimaryColor}
        contentPadding={0}
      >
        <Column
          spacing={Platform.OS === "ios" ? 20 : 16}
          style={{ paddingTop: Platform.OS === "ios" ? 20 : 0, paddingBottom: Platform.OS === "ios" ? 20 : 24, paddingHorizontal: Platform.OS === "ios" ? 20 : 24 }}
        >
          {
            Platform.OS === "android" ?
              <Text textStyle={{ fontSize: 22, fontWeight: "400", color: colorTheme.headerTextColor }}>
                {`Apply Profile '${props.presetName}'`}
              </Text>
              : <HStack alignment="top">
                <SwiftText modifiers={[font({ textStyle: "title2", weight: "bold" }), foregroundStyle(colorTheme.headerTextColor)]}>
                  {`Apply Profile '${props.presetName}'`}
                </SwiftText>
                <Spacer />
                <SwiftButton role="close" label="Close" systemImage="xmark" onPress={cancel} modifiers={[labelStyle("iconOnly"), buttonStyle("glass"), buttonBorderShape("circle"), tint(colorTheme.headerTextColor)]} />
              </HStack>
          }

          <ListItem
            trailing={<Switch value={applyAsNew} onValueChange={(isOn) => setApplyAsNew(isOn)} />}
            supportingText={Platform.OS === "android" ?
              <Text textStyle={{ fontSize: 14, color: colorTheme.disabledButtonColor }}>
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
                  <Text modifiers={[font({ textStyle: "headline" }), foregroundStyle(colorTheme.buttonTextColor), frame({ maxWidth: Infinity })]}>Apply Profile</Text>
                </Button>
              </Column>
          }
        </Column>
      </BottomSheet>
    </Host>
  )
}