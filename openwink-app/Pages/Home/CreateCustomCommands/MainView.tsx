import { useCallback, useState } from "react";
import { View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";

import { DefaultCommandValueEnglish } from "../../../helper/Constants";
import { AUX_ID, AuxButtonStore, CustomCommandStore, CustomOEMButtonStore } from "../../../Storage";
import { useColorTheme } from "../../../hooks/useColorTheme";
import { IconButton, List, Row, SearchBarFilter, Section, ThemeHost } from "../../../Components";
import { ModifyType } from "./ModifyView";
import { CommandOutput } from "../../../helper/Types";
import { useBleMonitor } from "../../../Providers/BleMonitorProvider";

interface IMainViewProps {
  setModifyType: (type: ModifyType) => void;
  setEditCommandName: React.Dispatch<React.SetStateAction<string>>;
}

const FILTERS = ["Delay", ...DefaultCommandValueEnglish] as const;

export function MainView({ setModifyType, setEditCommandName }: IMainViewProps) {
  const { theme, colorTheme } = useColorTheme();
  const { setAux1Action, setAux2Action } = useBleMonitor();
  const [customCommands, setCustomCommands] = useState([] as CommandOutput[]);
  const [filteredCommands, setFilteredCommands] = useState([] as CommandOutput[]);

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

  return (
    <View style={{ flex: 1, backgroundColor: colorTheme.backgroundPrimaryColor }}>

      <View style={[theme.screenInset, {
        flexDirection: "row",
        alignItems: "center",
        columnGap: 10,
        marginTop: 10,
        zIndex: 1,
      }]}>

        <ThemeHost matchContents>
          <IconButton
            icon="add"
            label="Create Command"
            large
            onPress={() => { setEditCommandName(""); setModifyType(ModifyType.CREATE); }}
          />
        </ThemeHost>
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

      <List>
        <Section>
          {
            filteredCommands.length > 0 ?
              filteredCommands.map(command => (
                <Row key={command.name} title={command.name}>
                  <IconButton
                    icon="create-outline"
                    label="Edit"
                    onPress={() => { setModifyType(ModifyType.EDIT); setEditCommandName(command.name); }}
                  />
                  <IconButton
                    icon="trash-outline"
                    label="Delete"
                    destructive
                    onPress={() => handleDeleteCommand(command.name)}
                  />
                </Row>
              ))
              : <Row title="No Commands Found" />
          }
        </Section>
      </List>
    </View>
  )

}