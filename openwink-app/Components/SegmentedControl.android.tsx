import { Text } from "@expo/ui";
import { SegmentedButton, SingleChoiceSegmentedButtonRow } from "@expo/ui/jetpack-compose";
import { fillMaxWidth } from "@expo/ui/jetpack-compose/modifiers";

import { useColorTheme } from "../hooks/useColorTheme";
import { ISegmentedControlProps } from "./SegmentedControl.ios";

export function SegmentedControl({
  options,
  selected,
  disabled,
  onSelect,
}: ISegmentedControlProps) {
  const { colorTheme } = useColorTheme();

  return (
    <SingleChoiceSegmentedButtonRow modifiers={[fillMaxWidth()]}>
      {
        options.map((option) => (
          <SegmentedButton
            key={option}
            selected={option === selected}
            enabled={!disabled}
            onClick={() => onSelect(option)}
            colors={{
              activeContainerColor: colorTheme.buttonColor,
              activeContentColor: colorTheme.buttonTextColor,
              activeBorderColor: colorTheme.buttonColor,
              inactiveContainerColor: "transparent",
              inactiveContentColor: colorTheme.headerTextColor,
              inactiveBorderColor: colorTheme.disabledButtonColor,
            }}
          >
            <SegmentedButton.Label>
              <Text>{option}</Text>
            </SegmentedButton.Label>
          </SegmentedButton>
        ))
      }
    </SingleChoiceSegmentedButtonRow>
  );
}