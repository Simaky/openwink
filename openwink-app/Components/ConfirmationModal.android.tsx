import { Text } from "@expo/ui";
import { AlertDialog, TextButton } from "@expo/ui/jetpack-compose";

import { useColorTheme } from "../hooks/useColorTheme";
import { IConfirmationModalProps } from "./ConfirmationModal.ios";
import { ThemeHost } from "./ThemeHost";

export function ConfirmationModal({
  visible,
  onRequestClose,
  onConfirm,
  header,
  body,
  cancelButton,
  confirmButton,
  disableConfirmation,
}: IConfirmationModalProps) {

  const { colorTheme } = useColorTheme();

  if (!visible) return null;

  return (
    <ThemeHost style={{ position: "absolute" }}>
      <AlertDialog
        onDismissRequest={onRequestClose}
        colors={{
          containerColor: colorTheme.backgroundSecondaryColor,
          titleContentColor: colorTheme.headerTextColor,
          textContentColor: colorTheme.textColor,
        }}
      >
        <AlertDialog.Title>
          <Text textStyle={{ fontSize: 24 }}>{header}</Text>
        </AlertDialog.Title>
        <AlertDialog.Text>
          <Text>{body}</Text>
        </AlertDialog.Text>
        <AlertDialog.ConfirmButton>
          <TextButton
            onClick={onConfirm}
            enabled={!disableConfirmation}
            colors={{ contentColor: colorTheme.warning, disabledContentColor: `${colorTheme.textColor}61` }}
          >
            <Text>{confirmButton}</Text>
          </TextButton>
        </AlertDialog.ConfirmButton>
        <AlertDialog.DismissButton>
          <TextButton onClick={onRequestClose} colors={{ contentColor: colorTheme.headerTextColor }}>
            <Text>{cancelButton}</Text>
          </TextButton>
        </AlertDialog.DismissButton>
      </AlertDialog>
    </ThemeHost>
  )
}