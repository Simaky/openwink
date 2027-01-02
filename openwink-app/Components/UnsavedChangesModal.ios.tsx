import { useEffect } from "react";
import { Alert } from "react-native";

export interface IUnsavedChangesModalProps {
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

  useEffect(() => {
    if (!visible) return;

    Alert.alert("Save Changes?", "You have unsaved changes. Would you like to save before exiting? Unsaved changes will be discarded.", [
      { text: "Save", onPress: saveChanges, isPreferred: true },
      { text: "Discard", style: "destructive", onPress: discardChanges },
      { text: "Cancel", style: "cancel", onPress: cancel },
    ]);
  }, [visible]);

  return null;
}