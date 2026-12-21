import { useEffect, useState } from "react";
import { useColorTheme } from "../../../hooks/useColorTheme";
import { SettingsPresetsStore } from "../../../Storage/SettingsPresetsStore";
import { Platform } from "react-native";
import Toast from "react-native-toast-message";
import { BottomSheet, Button, Column, Host, Text, TextInput } from "@expo/ui";
import { Button as ComposeButton, FilledTonalButton } from "@expo/ui/jetpack-compose";
import { fillMaxWidth } from "@expo/ui/jetpack-compose/modifiers";
import { buttonBorderShape, buttonStyle, contentShape, controlSize, font, foregroundStyle, frame, labelStyle, padding, shapes, tint } from "@expo/ui/swift-ui/modifiers";
import { Button as SwiftButton, HStack, Spacer, Text as SwiftText, VStack } from "@expo/ui/swift-ui";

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
        contentPadding={0}
      >
        <Column
          spacing={Platform.OS === "ios" ? 20 : 16}
          style={{ paddingTop: Platform.OS === "ios" ? 20 : 0, paddingBottom: Platform.OS === "ios" ? 20 : 24, paddingHorizontal: Platform.OS === "ios" ? 20 : 24 }}
        >
          {
            Platform.OS === "android" ?
              <Column spacing={8}>
                <Text textStyle={{ fontSize: 22, fontWeight: "400", color: colorTheme.headerTextColor }}>
                  {presetExists ? "Update Profile" : "Create Profile"}
                </Text>

                <Text textStyle={{ fontSize: 14, color: `${colorTheme.textColor}B3` }}>
                  Profiles are based on your current settings. View them in Settings → Information.
                </Text>
              </Column>
              : <HStack alignment="top">
                <VStack alignment="leading" spacing={4}>
                  <SwiftText modifiers={[font({ textStyle: "title2", weight: "bold" }), foregroundStyle(colorTheme.headerTextColor)]}>
                    {presetExists ? "Update Profile" : "Create Profile"}
                  </SwiftText>
                  <SwiftText modifiers={[font({ textStyle: "subheadline" }), foregroundStyle({ type: "hierarchical", style: "secondary" })]}>
                    Profiles are based on your current settings. View them in Settings → Information.
                  </SwiftText>
                </VStack>
                <Spacer />
                <SwiftButton role="close" label="Close" systemImage="xmark" onPress={cancel} modifiers={[labelStyle("iconOnly"), buttonStyle("glass"), buttonBorderShape("circle"), tint(colorTheme.headerTextColor)]} />
              </HStack>
          }

          <TextInput
            defaultValue={props.startPresetName || ""}
            editable={props.startPresetName === undefined}
            onChangeText={(text) => setPresetName(text)}
            placeholder="Enter profile name..."
            maxLength={15}
            placeholderTextColor={colorTheme.disabledButtonColor}
            textStyle={{ color: colorTheme.textColor }}
            style={{ width: Platform.OS === "ios" ? undefined : "100%", backgroundColor: colorTheme.backgroundSecondaryColor, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 14 }}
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
                  <Text modifiers={[font({ textStyle: "headline" }), foregroundStyle(colorTheme.buttonTextColor), frame({ maxWidth: Infinity })]}>{`${presetExists ? "Update" : "Create"} Profile`}</Text>
                </Button>
                <Button modifiers={[buttonStyle("plain")]} onPress={cancel}>
                  <Text modifiers={[foregroundStyle(colorTheme.headerTextColor), frame({ maxWidth: Infinity }), padding({ vertical: 12 }), contentShape(shapes.rectangle())]}>Cancel</Text>
                </Button>
              </Column>
          }
        </Column>
      </BottomSheet>
    </Host>
  )
}