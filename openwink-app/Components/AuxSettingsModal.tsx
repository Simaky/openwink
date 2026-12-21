import { Platform, View } from "react-native";
import { useColorTheme } from "../hooks/useColorTheme";
import { ButtonBehaviors, CommandOutput } from "../helper/Types";
import { AUX_ID, AUX_SWITCH_TYPE, AuxButtonStore, CustomCommandStore } from "../Storage";
import { SearchBarFilter } from "./SearchBarFilter";
import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useEffect, useState } from "react";
import { buttonBehaviorMap, DefaultCommandValueEnglish } from "../helper/Constants";
import IonIcons from "@expo/vector-icons/Ionicons";
import { BottomSheet, Button, Column, FieldGroup, Host, ListItem, RNHostView, Switch, Text } from "@expo/ui";
import { Button as ComposeButton, FilledTonalButton, SegmentedButton, SingleChoiceSegmentedButtonRow } from "@expo/ui/jetpack-compose";
import { fillMaxWidth, weight } from "@expo/ui/jetpack-compose/modifiers";
import { Button as SwiftButton, HStack, Picker, Spacer, Text as SwiftText } from "@expo/ui/swift-ui";
import { buttonBorderShape, buttonStyle, contentShape, controlSize, font, foregroundStyle, frame, labelStyle, listRowBackground, padding, pickerStyle, scrollContentBackground, shapes, tag, tint } from "@expo/ui/swift-ui/modifiers";

const auxCategories = ["Actions", "Config"] as const;

type AUX_SWITCH_SETTINGS = {
  switchType: AUX_SWITCH_TYPE, // todo: aux settings - switch / looping
  looping: boolean
};

interface IAuxSettingsModalProps {
  visible: boolean;
  setAux: (action: ButtonBehaviors | CommandOutput, settings: AUX_SWITCH_SETTINGS) => void;
  close: () => void;
  auxToDisplay: AUX_ID;
  initialValues: {
    action: ButtonBehaviors | CommandOutput;
    buttonType: AUX_SWITCH_TYPE;
    looping: boolean;
  };
}

export function AuxSettingsModal({
  visible,
  setAux,
  auxToDisplay,
  close,
  initialValues,
}: IAuxSettingsModalProps) {

  const { colorTheme, themeName } = useColorTheme();

  const [commands, setCommands] = useState<CommandOutput[]>([]);
  const [filteredCommands, setFilteredCommands] = useState<CommandOutput[]>([]);

  const [selectedAction, setSelectedAction] = useState({} as CommandOutput);
  const [selectedCategory, setSelectedCategory] = useState("Actions" as typeof auxCategories[number]);

  const [switchType, setSwitchType] = useState(initialValues.buttonType);
  const [looping, setLooping] = useState(initialValues.looping);

  useEffect(() => {
    const commandsFromStorage: CommandOutput[] = [];

    for (const behavior in buttonBehaviorMap) {
      if (behavior === "Default Behavior") continue;
      commandsFromStorage.push({
        name: behavior,
        command: undefined,
      });
    }

    const cmds = CustomCommandStore.getAll();
    for (const cmd of cmds) {
      commandsFromStorage.push(cmd);
    }

    for (const cmd of commandsFromStorage) {
      if (typeof initialValues.action === "string" && initialValues.action === cmd.name) setSelectedAction(cmd);
      else if (typeof initialValues.action === "object" && initialValues.action.name === cmd.name) setSelectedAction(cmd);
    }

    setSwitchType(initialValues.buttonType);
    setLooping(initialValues.looping);
    setCommands(commandsFromStorage);
    setFilteredCommands(commandsFromStorage);
    setSelectedCategory("Actions");
  }, [visible, initialValues.action, initialValues.buttonType, initialValues.looping]);


  // ios wraps row icons itself, compose stretches them unless hosted
  const hostIcon = (icon: React.ReactElement) => Platform.OS === "android" ? <RNHostView matchContents>{icon}</RNHostView> : icon;
  const radio = (on: boolean) => hostIcon(
    <IonIcons name={on ? "radio-button-on-outline" : "radio-button-off-outline"} size={22} color={on ? colorTheme.headerTextColor : colorTheme.disabledButtonColor} />
  );

  return (
    <Host
      style={{ position: "absolute" }}
      colorScheme={themeName === "crystalWhite" ? "light" : "dark"}
      seedColor={colorTheme.buttonColor}
    >
      <BottomSheet
        isPresented={visible}
        onDismiss={close}
        snapPoints={Platform.OS === "android" ? ["full"] : ["half", "full"]}
        containerColor={Platform.OS === "android" ? colorTheme.backgroundPrimaryColor : undefined}
        contentPadding={0}
      >
        <Column spacing={Platform.OS === "ios" ? 20 : 16} style={{ paddingTop: Platform.OS === "ios" ? 20 : 0, paddingBottom: Platform.OS === "ios" ? 20 : 24 }}>
          {
            Platform.OS === "android" ?
              <Text
                style={{ paddingHorizontal: 24 }}
                textStyle={{ fontSize: 22, fontWeight: "400", color: colorTheme.headerTextColor }}
              >
                {`Editing Aux Button ${auxToDisplay === AUX_ID.AUX1 ? "One" : "Two"}`}
              </Text>
              : <HStack modifiers={[padding({ horizontal: 20 })]}>
                <SwiftText modifiers={[font({ textStyle: "title2", weight: "bold" }), foregroundStyle(colorTheme.headerTextColor)]}>
                  {`Editing Aux Button ${auxToDisplay === AUX_ID.AUX1 ? "One" : "Two"}`}
                </SwiftText>
                <Spacer />
                <SwiftButton role="close" label="Close" systemImage="xmark" onPress={close} modifiers={[labelStyle("iconOnly"), buttonStyle("glass"), buttonBorderShape("circle"), tint(colorTheme.headerTextColor)]} />
              </HStack>
          }

          {
            Platform.OS === "android" ?
              <Column style={{ paddingHorizontal: 24 }}>
                <SingleChoiceSegmentedButtonRow modifiers={[fillMaxWidth()]}>
                  {
                    auxCategories.map((category) => (
                      <SegmentedButton
                        key={category}
                        selected={category === selectedCategory}
                        onClick={() => setSelectedCategory(category)}
                        colors={{
                          activeContainerColor: colorTheme.buttonColor,
                          activeContentColor: colorTheme.buttonTextColor,
                          activeBorderColor: colorTheme.buttonColor,
                          inactiveContainerColor: colorTheme.backgroundPrimaryColor,
                          inactiveContentColor: colorTheme.headerTextColor,
                          inactiveBorderColor: colorTheme.disabledButtonColor,
                        }}
                      >
                        <SegmentedButton.Label>
                          <Text>{category}</Text>
                        </SegmentedButton.Label>
                      </SegmentedButton>
                    ))
                  }
                </SingleChoiceSegmentedButtonRow>
              </Column>
              : <Picker
                selection={selectedCategory}
                onSelectionChange={(category) => setSelectedCategory(category)}
                modifiers={[pickerStyle("segmented"), frame({ maxWidth: Infinity }), padding({ horizontal: 20 })]}
              >
                {
                  auxCategories.map((category) => (
                    <SwiftText key={category} modifiers={[tag(category)]}>{category}</SwiftText>
                  ))
                }
              </Picker>
          }

          {
            selectedCategory === "Actions" &&
            <RNHostView matchContents={{ vertical: true }}>
              <View style={{ width: "100%", paddingHorizontal: Platform.OS === "ios" ? 20 : 24 }}>
                <SearchBarFilter
                  useFilters={false}
                  filterables={commands}
                  searchFilterKey="name"
                  onFilterTextChange={() => { }}
                  onFilteredItemsUpdate={(filteredItems) =>
                    setFilteredCommands(filteredItems)
                  }
                  backgroundColor={colorTheme.backgroundSecondaryColor}
                  placeholderText="Find action by name..."
                />
              </View>
            </RNHostView>
          }

          <FieldGroup
            style={{ backgroundColor: Platform.OS === "android" ? colorTheme.backgroundPrimaryColor : undefined }}
            modifiers={Platform.OS === "android" ? [weight(1)] : [scrollContentBackground("hidden")]}
          >
            {
              selectedCategory === "Actions" ?
                <FieldGroup.Section>
                  {
                    filteredCommands.map((cmd, i) => (
                      <ListItem
                        key={`${cmd.name}-${i}-cmd`}
                        onPress={() => {
                          setSelectedAction(cmd);

                          if (!cmd.command)
                            setLooping(false);
                        }}
                        trailing={radio(cmd.name === selectedAction.name)}
                        modifiers={Platform.OS === "ios" ? [listRowBackground(colorTheme.backgroundSecondaryColor)] : undefined}
                        colors={{ containerColor: colorTheme.backgroundSecondaryColor }}
                      >
                        {cmd.name}
                      </ListItem>
                    ))
                  }
                </FieldGroup.Section>
                : <>
                  <FieldGroup.Section title="Auxiliary Button Type">
                    <ListItem
                      onPress={() => setSwitchType(AUX_SWITCH_TYPE.LATCHING)}
                      trailing={radio(switchType !== AUX_SWITCH_TYPE.MOMENTARY)}
                      modifiers={Platform.OS === "ios" ? [listRowBackground(colorTheme.backgroundSecondaryColor)] : undefined}
                      colors={{ containerColor: colorTheme.backgroundSecondaryColor }}
                    >
                      Latching
                    </ListItem>
                    <ListItem
                      onPress={() => setSwitchType(AUX_SWITCH_TYPE.MOMENTARY)}
                      trailing={radio(switchType === AUX_SWITCH_TYPE.MOMENTARY)}
                      modifiers={Platform.OS === "ios" ? [listRowBackground(colorTheme.backgroundSecondaryColor)] : undefined}
                      colors={{ containerColor: colorTheme.backgroundSecondaryColor }}
                    >
                      Momentary
                    </ListItem>
                    <FieldGroup.SectionFooter>
                      <Text textStyle={Platform.OS === "android" ? { fontSize: 14, color: colorTheme.disabledButtonColor } : undefined}>
                        Latching and momentary buttons both activate the sequence when switched on. When looping is enabled with a custom macro action, latching switches repeat the action until switched off, while momentary buttons require another press to stop it.
                      </Text>
                    </FieldGroup.SectionFooter>
                  </FieldGroup.Section>

                  <FieldGroup.Section title="Macro Looping">
                    <ListItem
                      trailing={<Switch value={looping} onValueChange={(isOn) => setLooping(isOn)} disabled={!selectedAction.command} />}
                      modifiers={Platform.OS === "ios" ? [listRowBackground(colorTheme.backgroundSecondaryColor)] : undefined}
                      colors={{ containerColor: colorTheme.backgroundSecondaryColor }}
                    >
                      {looping ? "Enabled" : "Disabled"}
                    </ListItem>
                    <FieldGroup.SectionFooter>
                      <Text textStyle={Platform.OS === "android" ? { fontSize: 14, color: colorTheme.disabledButtonColor } : undefined}>
                        Macro looping is only compatible with custom macros. When enabled, the custom macro will loop continuously until canceled.
                      </Text>
                    </FieldGroup.SectionFooter>
                  </FieldGroup.Section>
                </>
            }
          </FieldGroup>

          {
            Platform.OS === "android" ?
              <Column spacing={8} style={{ paddingHorizontal: 24 }}>
                <ComposeButton
                  modifiers={[fillMaxWidth()]}
                  onClick={() => {
                    if (!selectedAction.command)
                      setAux(selectedAction.name as ButtonBehaviors, { looping, switchType });
                    else
                      setAux(selectedAction, { looping, switchType });
                  }}
                  colors={{ containerColor: colorTheme.buttonColor, contentColor: colorTheme.buttonTextColor }}
                >
                  <Text>Apply Changes</Text>
                </ComposeButton>
                <FilledTonalButton
                  modifiers={[fillMaxWidth()]}
                  onClick={close}
                  colors={{ containerColor: colorTheme.backgroundSecondaryColor, contentColor: colorTheme.headerTextColor }}
                >
                  <Text>Cancel</Text>
                </FilledTonalButton>
              </Column>
              : <Column spacing={8} style={{ paddingHorizontal: 20 }}>
                <Button
                  modifiers={[buttonStyle("glassProminent"), controlSize("large")]}
                  onPress={() => {
                    if (!selectedAction.command)
                      setAux(selectedAction.name as ButtonBehaviors, { looping, switchType });
                    else
                      setAux(selectedAction, { looping, switchType });
                  }}
                >
                  <Text modifiers={[font({ textStyle: "headline" }), foregroundStyle(colorTheme.buttonTextColor), frame({ maxWidth: Infinity })]}>Apply Changes</Text>
                </Button>
                <Button modifiers={[buttonStyle("plain")]} onPress={close}>
                  <Text modifiers={[foregroundStyle(colorTheme.headerTextColor), frame({ maxWidth: Infinity }), padding({ vertical: 12 }), contentShape(shapes.rectangle())]}>Cancel</Text>
                </Button>
              </Column>
          }
        </Column>
      </BottomSheet>
    </Host>
  )
}