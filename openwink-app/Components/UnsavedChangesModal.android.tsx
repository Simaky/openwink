import { Row, Text } from "@expo/ui";
import { AlertDialog, TextButton } from "@expo/ui/jetpack-compose";

import { useColorTheme } from "../hooks/useColorTheme";
import { IUnsavedChangesModalProps } from "./UnsavedChangesModal.ios";
import { ThemeHost } from "./ThemeHost";

export function UnsavedChangesModal({
  visible,
  cancel,
  discardChanges,
  saveChanges
}: IUnsavedChangesModalProps) {

  const { colorTheme } = useColorTheme();

  if (!visible) return null;

  return (
    <ThemeHost style={{ position: "absolute" }}>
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
    </ThemeHost>
  )
}