import { useEffect } from "react";
import { Alert, Platform } from "react-native";
import { Host, Text } from "@expo/ui";
import { AlertDialog, TextButton } from "@expo/ui/jetpack-compose";

import { useColorTheme } from "../hooks/useColorTheme";

interface IConfirmationModalProps {
  animationType?: "slide" | "none" | "fade" | undefined;
  visible: boolean;
  onRequestClose: () => void;
  onConfirm: () => void;
  header: string;
  body: string;
  confirmButton: string;
  cancelButton: string;
  disableConfirmation?: boolean;
}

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

  const { colorTheme, themeName } = useColorTheme();

  // ios uses the system alert
  useEffect(() => {
    if (Platform.OS !== "ios" || !visible) return;

    Alert.alert(header, body, [
      { text: cancelButton, style: "cancel", onPress: onRequestClose },
      ...(disableConfirmation ? [] : [{ text: confirmButton, style: "destructive" as const, onPress: onConfirm }]),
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
    </Host>
  )
}