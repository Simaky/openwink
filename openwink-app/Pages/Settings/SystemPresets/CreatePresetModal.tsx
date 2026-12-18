import { useEffect, useState } from "react";
import { useColorTheme } from "../../../hooks/useColorTheme";
import { SettingsPresetsStore } from "../../../Storage/SettingsPresetsStore";
import { Platform } from "react-native";
import Toast from "react-native-toast-message";
import { BottomSheet, Button, Column, Host, Text, TextInput } from "@expo/ui";
import { Button as ComposeButton, FilledTonalButton } from "@expo/ui/jetpack-compose";
import { fillMaxWidth } from "@expo/ui/jetpack-compose/modifiers";
import { buttonStyle, controlSize, frame } from "@expo/ui/swift-ui/modifiers";

interface ICreatePresetModalInterface {
  close: () => void;
  visible: boolean;
  startPresetName?: string;
}
export const CreatePresetModal = (props: ICreatePresetModalInterface) => {

  const { colorTheme, themeName } = useColorTheme();

  const [presetName, setPresetName] = useState("");
  const presetExists = SettingsPresetsStore.existsByName(presetName);

  const saveProfile = (name: string) => {
    const exists = SettingsPresetsStore.existsByName(name);

    SettingsPresetsStore.saveFromCurrent(name);
    setPresetName("");
    props.close();

    if (exists) // Update toast
      Toast.show({
        type: "success",
        text1: "Profile Updated",
        text2: `The profile '${name}' has been updated successfully.`,
      });
    else // Create toast
      Toast.show({
        type: "success",
        text1: "Profile Created",
        text2: `The profile '${name}' has been created successfully.`,
      });
  }

  useEffect(() => {
    if (props.startPresetName !== undefined) {
      setPresetName(props.startPresetName);
    } else {
      setPresetName("");
    }
  }, [props.startPresetName]);


  const cancel = () => { setPresetName(""); props.close(); };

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
            {presetExists ? "Update Profile" : "Create Profile"}
          </Text>

          <Text textStyle={{ color: colorTheme.textColor }}>
            Profiles are based on your current settings. View them in Settings → Information.
          </Text>

          <TextInput
            defaultValue={props.startPresetName || ""}
            editable={props.startPresetName === undefined}
            onChangeText={(text) => setPresetName(text)}
            placeholder="Enter profile name..."
            maxLength={15}
            placeholderTextColor={colorTheme.disabledButtonColor}
            textStyle={{ color: colorTheme.textColor }}
            style={{ width: "100%", backgroundColor: colorTheme.backgroundSecondaryColor, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 14 }}
          />

          {
            Platform.OS === "android" ?
              <Column spacing={8}>
                <ComposeButton
                  modifiers={[fillMaxWidth()]}
                  enabled={presetName.length >= 3}
                  onClick={() => saveProfile(presetName)}
                  colors={{
                    containerColor: colorTheme.buttonColor,
                    contentColor: colorTheme.buttonTextColor,
                    disabledContainerColor: `${colorTheme.textColor}1F`,
                    disabledContentColor: `${colorTheme.textColor}61`,
                  }}
                >
                  <Text>{`${presetExists ? "Update" : "Create"} Profile`}</Text>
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
                <Button
                  modifiers={[buttonStyle("glassProminent"), controlSize("large")]}
                  disabled={presetName.length < 3}
                  onPress={() => saveProfile(presetName)}
                >
                  <Text modifiers={[frame({ maxWidth: Infinity })]}>{`${presetExists ? "Update" : "Create"} Profile`}</Text>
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