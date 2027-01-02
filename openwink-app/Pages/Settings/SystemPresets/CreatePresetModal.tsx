import { useEffect, useState } from "react";
import { useColorTheme } from "../../../hooks/useColorTheme";
import { SettingsPresetsStore } from "../../../Storage/SettingsPresetsStore";
import { Platform } from "react-native";
import Toast from "react-native-toast-message";
import { TextInput } from "@expo/ui";
import { SheetModal } from "../../../Components";

interface ICreatePresetModalInterface {
  close: () => void;
  visible: boolean;
  startPresetName?: string;
}
export const CreatePresetModal = (props: ICreatePresetModalInterface) => {

  const { colorTheme } = useColorTheme();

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
    <SheetModal
      visible={props.visible}
      title={presetExists ? "Update Profile" : "Create Profile"}
      subtitle="Profiles are based on your current settings. View them in Settings → System Information."
      close={cancel}
      submitText={`${presetExists ? "Update" : "Create"} Profile`}
      submit={() => saveProfile(presetName)}
      disabled={presetName.length < 3}
      padded
    >
      <TextInput
        defaultValue={props.startPresetName || ""}
        editable={props.startPresetName === undefined}
        onChangeText={(text) => setPresetName(text)}
        placeholder="Enter profile name..."
        maxLength={15}
        autoFocus={Platform.OS === "ios" && props.startPresetName === undefined}
        placeholderTextColor={colorTheme.disabledButtonColor}
        textStyle={{ color: colorTheme.textColor }}
        style={{ width: Platform.OS === "ios" ? undefined : "100%", backgroundColor: colorTheme.backgroundSecondaryColor, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 14 }}
      />
    </SheetModal>
  )
}