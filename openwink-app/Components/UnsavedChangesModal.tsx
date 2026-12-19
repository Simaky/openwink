import { useEffect } from "react";
import { Alert, Platform } from "react-native";
import { Host, Row, Text } from "@expo/ui";
import { AlertDialog, TextButton } from "@expo/ui/jetpack-compose";
import { useColorTheme } from "../hooks/useColorTheme";

interface IUnsavedChangesModalProps {
  visible: boolean;
  saveChanges: () => void;
  discardChanges: () => void;
  cancel: () => void;
}

export function UnsavedChangesModal({
  visible,
  cancel,
  discardChanges,
  saveChanges
}: IUnsavedChangesModalProps) {

  const { colorTheme, themeName } = useColorTheme();

  // ios uses the system alert
  useEffect(() => {
    if (Platform.OS !== "ios" || !visible) return;

    Alert.alert("Save Changes?", "You have unsaved changes. Would you like to save before exiting? Unsaved changes will be discarded.", [
      { text: "Save", onPress: saveChanges, isPreferred: true },
      { text: "Discard", style: "destructive", onPress: discardChanges },
      { text: "Cancel", style: "cancel", onPress: cancel },
    ]);
  }, [visible]);

  if (Platform.OS === "ios" || !visible) return null;

  return (
    <Host
      style={{ position: "absolute" }}
      colorScheme={themeName === "crystalWhite" ? "light" : "dark"}
      seedColor={colorTheme.buttonColor}
    >
      <AlertDialog
        onDismissRequest={cancel}
        colors={{
          containerColor: colorTheme.backgroundSecondaryColor,
          titleContentColor: colorTheme.headerTextColor,
          textContentColor: colorTheme.textColor,
        }}
      >
        <AlertDialog.Title>
          <Text textStyle={{ fontSize: 24 }}>Save Changes?</Text>
        </AlertDialog.Title>
        <AlertDialog.Text>
          <Text>You have unsaved changes. Would you like to save before exiting? Unsaved changes will be discarded.</Text>
        </AlertDialog.Text>
        <AlertDialog.ConfirmButton>
          <TextButton onClick={saveChanges} colors={{ contentColor: colorTheme.headerTextColor }}>
            <Text textStyle={{ fontWeight: "700" }}>Save</Text>
          </TextButton>
        </AlertDialog.ConfirmButton>
        <AlertDialog.DismissButton>
          <Row>
            <TextButton onClick={cancel} colors={{ contentColor: colorTheme.headerTextColor }}>
              <Text>Cancel</Text>
            </TextButton>
            <TextButton onClick={discardChanges} colors={{ contentColor: colorTheme.warning }}>
              <Text>Discard</Text>
            </TextButton>
          </Row>
        </AlertDialog.DismissButton>
      </AlertDialog>
    </Host>
  )
}