import { Picker, Text } from "@expo/ui/swift-ui";
import { disabled as disabledModifier, frame, pickerStyle, tag } from "@expo/ui/swift-ui/modifiers";

export interface ISegmentedControlProps {
  options: readonly string[];
  selected?: string;
  disabled?: boolean;
  onSelect: (option: any) => void;
}

export function SegmentedControl({
  options,
  selected,
  disabled = false,
  onSelect,
}: ISegmentedControlProps) {
  return (
    <Picker
      selection={selected}
      onSelectionChange={onSelect}
      modifiers={[pickerStyle("segmented"), frame({ maxWidth: Infinity }), disabledModifier(disabled)]}
    >
      {options.map((option) => <Text key={option} modifiers={[tag(option)]}>{option}</Text>)}
    </Picker>
  );
}