import { BottomToolbar } from "./BottomToolbar";
import { HostButton } from "./HostButton";


interface ISettingsToolbar {
  reset: () => void;
  save: () => void;
  resetText: string;
  saveText: string;
  disabled: boolean;
}
export function SettingsToolbar({
  disabled,
  reset,
  resetText,
  save,
  saveText,
}: ISettingsToolbar) {
  return (
    <BottomToolbar>
      <HostButton text={resetText} disabled={disabled} onPress={reset} />
      <HostButton text={saveText} primary disabled={disabled} onPress={save} />
    </BottomToolbar>
  )
}