import { useCallback, useEffect, useState } from "react";
import { ImageSourcePropType, Platform, View } from "react-native";
import IonIcons from "@expo/vector-icons/Ionicons";
import { useFocusEffect } from "@react-navigation/native";
import { FieldGroup, Host, ListItem } from "@expo/ui";
import { Icon, IconButton, Row as ComposeRow } from "@expo/ui/jetpack-compose";
import { buttonBorderShape, buttonStyle, controlSize, imageScale, labelStyle, listRowBackground, scrollContentBackground, scrollDismissesKeyboard, tint } from "@expo/ui/swift-ui/modifiers";
import { Button as SwiftButton, HStack, Spacer, SwipeActions, Text as SwiftText } from "@expo/ui/swift-ui";

import { DefaultCommandValueEnglish } from "../../../helper/Constants";
import { AUX_ID, AuxButtonStore, CustomCommandStore, CustomOEMButtonStore } from "../../../Storage";
import { useColorTheme } from "../../../hooks/useColorTheme";
import { SearchBarFilter } from "../../../Components";
import { ModifyType } from "./ModifyView";
import { CommandOutput } from "../../../helper/Types";
import { useBleMonitor } from "../../../Providers/BleMonitorProvider";

interface IMainViewProps {
  setModifyType: (type: ModifyType) => void;
  setEditCommandName: React.Dispatch<React.SetStateAction<string>>;
}

const FILTERS = ["Delay", ...DefaultCommandValueEnglish] as const;

export function MainView({ setModifyType, setEditCommandName }: IMainViewProps) {
  const { theme, colorTheme, themeName } = useColorTheme();
  const { setAux1Action, setAux2Action } = useBleMonitor();
  const [customCommands, setCustomCommands] = useState([] as CommandOutput[]);
  const [filteredCommands, setFilteredCommands] = useState([] as CommandOutput[]);
  const [androidIcons, setAndroidIcons] = useState([] as ImageSourcePropType[]);

  useEffect(() => {
    if (Platform.OS !== "android") return;
    Promise.all([
      IonIcons.getImageSource("create-outline", 20, colorTheme.headerTextColor),
      IonIcons.getImageSource("close", 20, colorTheme.headerTextColor),
      IonIcons.getImageSource("add", 24, colorTheme.headerTextColor),
    ]).then((icons) => setAndroidIcons(icons as ImageSourcePropType[]));
  }, []);

  const getCommandsFromStorage = () => {
    const storedCommands = CustomCommandStore.getAll();
    setCustomCommands(storedCommands);
    setFilteredCommands(storedCommands);
  }

  const handleDeleteCommand = (deletedName: string) => {
    CustomCommandStore.deleteCommand(deletedName);

    // Remove deleted command's name from any OEM button bindings while preserving its sequence
    const allCustomButtons = CustomOEMButtonStore.getAllBy((press) => press.customCommand !== undefined);
    for (const btnAction of allCustomButtons) {
      if (btnAction.customCommand?.name === deletedName) {
        CustomOEMButtonStore.set(btnAction.presses, {
          name: "",
          command: btnAction.customCommand.command,
        });
      }
    }

    // Remove deleted command's name from any Aux button bindings while preserving its sequence
    for (const auxId of [AUX_ID.AUX1, AUX_ID.AUX2]) {
      const auxAction = AuxButtonStore.getAuxButtonAction(auxId);
      if (typeof auxAction === "object" && auxAction.name === deletedName) {
        const unnamedCmd: CommandOutput = {
          name: "",
          command: auxAction.command,
        };
        AuxButtonStore.setAuxButtonAction(auxId, unnamedCmd);
        if (auxId === AUX_ID.AUX1) {
          setAux1Action(unnamedCmd);
        } else {
          setAux2Action(unnamedCmd);
        }
      }
    }

    getCommandsFromStorage();
  };

  useFocusEffect(useCallback(() => {
    getCommandsFromStorage();
  }, []));

  const rowBackground = Platform.OS === "ios" ? [listRowBackground(colorTheme.backgroundSecondaryColor)] : undefined;
  const rowColors = { containerColor: colorTheme.backgroundSecondaryColor };

  return (
    <View style={[theme.container, Platform.OS === "ios" && { paddingBottom: 0 }]}>

      <View style={{
        width: "100%",
        flex: 1,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "flex-start",
        rowGap: Platform.OS === "ios" ? 0 : 20,
      }}>

        <View style={{
          width: "100%",
          display: "flex",
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: 5,
          columnGap: 10,
          marginTop: 10,
          zIndex: 1,
        }}>

          <Host
            matchContents
            colorScheme={themeName === "crystalWhite" ? "light" : "dark"}
            seedColor={colorTheme.buttonColor}
          >
            {
              Platform.OS === "ios" ? (
                <SwiftButton
                  label="Create Command"
                  systemImage="plus"
                  onPress={() => { setEditCommandName(""); setModifyType(ModifyType.CREATE); }}
                  modifiers={[labelStyle("iconOnly"), buttonStyle("glass"), buttonBorderShape("circle"), controlSize("large"), tint(colorTheme.headerTextColor)]}
                />
              ) : (
                androidIcons.length > 2 ?
                  <IconButton onClick={() => { setEditCommandName(""); setModifyType(ModifyType.CREATE); }}>
                    <Icon source={androidIcons[2]} tint={colorTheme.headerTextColor} size={24} />
                  </IconButton>
                  : <></>
              )
            }
          </Host>
          <SearchBarFilter
            useFilters
            searchFilterKey="name"
            filterTitleText="Filter by Command Type"
            filters={FILTERS}
            filterFn={({ filterType, itemsToFilter, selectedFilters }) => {
              if (selectedFilters.length < 1) return itemsToFilter;

              const filteredItems: CommandOutput[] = [];
              for (const cmd of itemsToFilter) {
                if (!cmd.command) continue;

                const mappedCommands = cmd.command.map(c => c.delay ? "Delay" : (DefaultCommandValueEnglish[c.transmitValue! - 1]));

                if (filterType === "inclusive") {
                  for (const filter of selectedFilters) {
                    if (mappedCommands.includes(filter)) {
                      filteredItems.push(cmd);
                      break;
                    }
                  }
                } else {
                  let includesAll = false;
                  for (let i = 0; i < selectedFilters.length; i++) {
                    const filter = selectedFilters[i];
                    if (!mappedCommands.includes(filter)) break;
                    if (i === selectedFilters.length - 1) includesAll = true;
                  }

                  if (includesAll) filteredItems.push(cmd);
                }
              }
              return filteredItems;
            }}
            filterables={customCommands}
            onFilteredItemsUpdate={(filteredItems) => setFilteredCommands(filteredItems)}
            onFilterTextChange={(filterText) => { }}
            onFiltersChange={(selectedFilters) => { }}
            placeholderText="Find command by name..."
          />
        </View>

        <Host
          style={{ flex: 1, alignSelf: "stretch", marginHorizontal: Platform.OS === "ios" ? -15 : 0 }}
          colorScheme={themeName === "crystalWhite" ? "light" : "dark"}
          seedColor={colorTheme.buttonColor}
        >
          <FieldGroup
            style={{ backgroundColor: colorTheme.backgroundPrimaryColor }}
            modifiers={Platform.OS === "ios" ? [scrollContentBackground("hidden"), scrollDismissesKeyboard("interactively")] : undefined}
          >
            <FieldGroup.Section>
              {
                filteredCommands.length > 0 ?
                  filteredCommands.map(command => Platform.OS === "ios" ? (
                    // native borderless buttons so edit and delete each fire on their own
                    <SwipeActions key={command.name}>
                      <HStack spacing={20} modifiers={rowBackground}>
                        <SwiftText>{command.name}</SwiftText>
                        <Spacer />
                        <SwiftButton
                          label="Edit"
                          systemImage="square.and.pencil"
                          onPress={() => { setModifyType(ModifyType.EDIT); setEditCommandName(command.name); }}
                          modifiers={[labelStyle("iconOnly"), buttonStyle("borderless"), imageScale("large"), tint(colorTheme.headerTextColor)]}
                        />
                        <SwiftButton
                          label="Delete"
                          systemImage="trash"
                          role="destructive"
                          onPress={() => handleDeleteCommand(command.name)}
                          modifiers={[labelStyle("iconOnly"), buttonStyle("borderless"), imageScale("large"), tint(colorTheme.warning)]}
                        />
                      </HStack>
                      <SwipeActions.Actions allowsFullSwipe={false}>
                        <SwiftButton label="Delete" systemImage="trash" onPress={() => handleDeleteCommand(command.name)} modifiers={[tint(colorTheme.warning)]} />
                      </SwipeActions.Actions>
                    </SwipeActions>
                  ) : (
                    <ListItem
                      trailing={androidIcons.length > 0 &&
                        // compose icon buttons, a hosted rn row here lost its size when the list remounted
                        <ComposeRow>
                          <IconButton onClick={() => { setModifyType(ModifyType.EDIT); setEditCommandName(command.name); }}>
                            <Icon source={androidIcons[0]} tint={colorTheme.headerTextColor} size={20} />
                          </IconButton>
                          <IconButton onClick={() => handleDeleteCommand(command.name)}>
                            <Icon source={androidIcons[1]} tint={colorTheme.headerTextColor} size={20} />
                          </IconButton>
                        </ComposeRow>
                      }
                      modifiers={rowBackground}
                      colors={rowColors}
                      key={command.name}
                    >
                      {command.name}
                    </ListItem>
                  ))
                  : <ListItem
                    modifiers={rowBackground}
                    colors={rowColors}
                  >
                    No Commands Found
                  </ListItem>
              }
            </FieldGroup.Section>
          </FieldGroup>
        </Host>
      </View>
    </View>
  )

}