import { useEffect } from "react";
import { Alert } from "react-native";

export interface IConfirmationModalProps {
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

  useEffect(() => {
    if (!visible) return;

    Alert.alert(header, body, [
      { text: cancelButton, style: "cancel", onPress: onRequestClose },
      ...(disableConfirmation ? [] : [{ text: confirmButton, style: "destructive" as const, onPress: onConfirm }]),
    ]);
  }, [visible]);

  return null;
}