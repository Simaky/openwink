import { Platform, View } from "react-native";
import { useColorTheme } from "../hooks/useColorTheme";
import { ButtonBehaviors, CommandOutput } from "../helper/Types";
import { AUX_ID, AUX_SWITCH_TYPE, AuxButtonStore, CustomCommandStore } from "../Storage";
import { SearchBarFilter } from "./SearchBarFilter";
import { SegmentedControl } from "./SegmentedControl";
import { SheetModal } from "./SheetModal";
import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useEffect, useState } from "react";
import { buttonBehaviorMap, DefaultCommandValueEnglish } from "../helper/Constants";
import IonIcons from "@expo/vector-icons/Ionicons";
import { Column, FieldGroup, ListItem, RNHostView, Switch, Text } from "@expo/ui";
import { weight } from "@expo/ui/jetpack-compose/modifiers";
import { Image, Spacer } from "@expo/ui/swift-ui";
import { frame, listRowBackground, padding, scrollContentBackground, scrollDismissesKeyboard } from "@expo/ui/swift-ui/modifiers";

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

  const { colorTheme } = useColorTheme();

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


  const radio = (on: boolean) => Platform.OS === "android" ?
    <RNHostView matchContents>
      <IonIcons name={on ? "radio-button-on-outline" : "radio-button-off-outline"} size={22} color={on ? colorTheme.headerTextColor : colorTheme.disabledButtonColor} />
    </RNHostView>
    : on ? <Image systemName="checkmark" color={colorTheme.headerTextColor} /> : undefined;

  return (
    <SheetModal
      visible={visible}
      title={`Editing Aux Button ${auxToDisplay === AUX_ID.AUX1 ? "One" : "Two"}`}
      close={close}
      submitText="Apply Changes"
      submit={() => {
        if (!selectedAction.command)
          setAux(selectedAction.name as ButtonBehaviors, { looping, switchType });
        else
          setAux(selectedAction, { looping, switchType });
      }}
      snapPoints={Platform.OS === "android" ? ["full"] : ["half", "full"]}
    >
      <Column style={{ paddingHorizontal: 20 }}>
        <SegmentedControl options={auxCategories} selected={selectedCategory} onSelect={setSelectedCategory} />
      </Column>

      {
        selectedCategory === "Actions" &&
        <RNHostView matchContents={{ vertical: true }}>
          <View style={{ width: "100%", paddingHorizontal: 20 }}>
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
        modifiers={Platform.OS === "android" ? [weight(1)] : [scrollContentBackground("hidden"), padding({ bottom: -120 }), scrollDismissesKeyboard("interactively")]}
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
                  <Text textStyle={Platform.OS === "android" ? { fontSize: 14, color: `${colorTheme.textColor}99` } : undefined}>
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
                  Loop Macro
                </ListItem>
                <FieldGroup.SectionFooter>
                  <Text textStyle={Platform.OS === "android" ? { fontSize: 14, color: `${colorTheme.textColor}99` } : undefined}>
                    Macro looping is only compatible with custom macros. When enabled, the custom macro will loop continuously until canceled.
                  </Text>
                </FieldGroup.SectionFooter>
              </FieldGroup.Section>
            </>
        }

        {
          Platform.OS === "ios" &&
          <FieldGroup.Section>
            <FieldGroup.SectionFooter>
              <Spacer modifiers={[frame({ height: 100 })]} />
            </FieldGroup.SectionFooter>
          </FieldGroup.Section>
        }
      </FieldGroup>
    </SheetModal>
  )
}