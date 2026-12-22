import { useCallback, useEffect, useState } from "react";
import { ImageSourcePropType, Platform, View } from "react-native";
import IonIcons from "@expo/vector-icons/Ionicons";
import { useFocusEffect } from "@react-navigation/native";
import { FieldGroup, Host, ListItem, RNHostView, Switch, Text } from "@expo/ui";
import { buttonStyle, contentShape, foregroundStyle, frame, imageScale, labelStyle, listRowBackground, scrollContentBackground, scrollDismissesKeyboard, shapes, tint } from "@expo/ui/swift-ui/modifiers";
import { Button as SwiftButton, HStack, Image, ImageProps, Spacer, Text as SwiftText } from "@expo/ui/swift-ui";
import { Icon, IconButton, Row as ComposeRow } from "@expo/ui/jetpack-compose";

import {
  CommandSequenceBottomSheet,
  SearchBarFilter,
} from "../../Components";
import { CustomCommandStore } from "../../Storage";
import { DefaultCommandValueEnglish } from "../../helper/Constants";
import { useColorTheme } from "../../hooks/useColorTheme";
import { useBleMonitor } from "../../Providers/BleMonitorProvider";
import { useBleCommand } from "../../Providers/BleCommandProvider";
import { MiataHeadlights } from "../../Components";
import { useBleConnection } from "../../Providers/BleConnectionProvider";
import { CommandOutput } from "../../helper/Types";


const FILTERS = ["Delay", ...DefaultCommandValueEnglish] as const;

export function CustomCommands() {
  const { theme, colorTheme, themeName } = useColorTheme();

  const {
    isConnected
  } = useBleConnection();

  const {
    headlightsBusy,
    leftStatus,
    rightStatus
  } = useBleMonitor();

  const { activeCommandName, customCommandInterrupt, sendCustomCommand } =
    useBleCommand();

  const [commands, setCommands] = useState<CommandOutput[]>([]);
  const [filteredCommands, setFilteredCommands] = useState<CommandOutput[]>([]);

  const [displayedCommand, setDisplayedCommand] =
    useState<CommandOutput | null>(null);


  const [commandLoop, setCommandLoop] = useState(false);
  const [androidIcons, setAndroidIcons] = useState([] as ImageSourcePropType[]);

  useEffect(() => {
    if (Platform.OS !== "android") return;
    Promise.all([
      IonIcons.getImageSource("play", 23, colorTheme.headerTextColor),
      IonIcons.getImageSource("pause", 23, colorTheme.headerTextColor),
      IonIcons.getImageSource("eye-outline", 23, colorTheme.headerTextColor),
      IonIcons.getImageSource("eye-off-outline", 23, colorTheme.headerTextColor),
    ]).then((icons) => setAndroidIcons(icons as ImageSourcePropType[]));
  }, []);

  useFocusEffect(
    useCallback(() => {
      const commandsFromStorage = CustomCommandStore.getAll();
      setCommands(commandsFromStorage);
      setFilteredCommands(commandsFromStorage);
    }, []),
  );

  const handleCommandInteraction = useCallback((
    command: CommandOutput,
    type: "start" | "stop",
  ) => {
    if (type === "stop") customCommandInterrupt();
    else {
      sendCustomCommand(command.name, command.command!, commandLoop);
    }
  }, [commandLoop]);

  const canRunCommands = isConnected && !activeCommandName && !headlightsBusy;

  const getCommandTextColor = (command: CommandOutput) => {
    if (activeCommandName) {
      return activeCommandName === command.name ?
        colorTheme.textColor
        : colorTheme.disabledButtonColor;
    }
    return canRunCommands ?
      colorTheme.textColor
      : colorTheme.disabledButtonColor;
  };

  const isPlayButtonDisabled = (command: CommandOutput) => {
    if (activeCommandName) {
      return activeCommandName !== command.name;
    }
    return !canRunCommands;
  };

  const getPlayIconName = (command: CommandOutput) => {
    if (activeCommandName && activeCommandName === command.name) {
      return "pause";
    }
    return "play";
  };

  const getCommandAction = (command: CommandOutput) => {
    if (activeCommandName && activeCommandName === command.name) {
      return "stop" as const;
    }
    return "start" as const;
  };

  const rowBackground = Platform.OS === "ios" ? [listRowBackground(colorTheme.backgroundSecondaryColor)] : undefined;
  const rowColors = { containerColor: colorTheme.backgroundSecondaryColor };
  // ios wraps row icons itself, compose stretches them unless hosted
  const hostIcon = (icon: React.ReactElement<{ size: number; color: string }>, symbol?: ImageProps["systemName"]) => Platform.OS === "android" ?
    <RNHostView matchContents>{icon}</RNHostView>
    : symbol ? <Image systemName={symbol} size={icon.props.size - 3} color={icon.props.color} modifiers={[frame({ width: icon.props.size + 6, height: icon.props.size })]} /> : icon;

  return (
    <View style={[theme.container, Platform.OS === "ios" && { paddingBottom: 0 }]}>
      <View style={[theme.contentContainer, { flex: 1 }, Platform.OS === "ios" && { rowGap: 8 }]}>
        <MiataHeadlights
          leftStatus={leftStatus}
          rightStatus={rightStatus}
        />
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            width: Platform.OS === "ios" ? "100%" : "90%",
            paddingHorizontal: Platform.OS === "ios" ? 5 : 0,
            columnGap: Platform.OS === "ios" ? 10 : 15,
            marginTop: 10,
            zIndex: 1,
          }}
        >
          <SearchBarFilter
            useFilters
            filterTitleText="Filter by Command Type"
            filterables={commands}
            searchFilterKey="name"
            filters={FILTERS}
            onFilterTextChange={() => { }}
            onFilteredItemsUpdate={(filteredItems) =>
              setFilteredCommands(filteredItems)
            }
            onFiltersChange={() => { }}
            placeholderText="Find command by name..."
            filterFn={({ filterType, itemsToFilter, selectedFilters }) => {
              if (selectedFilters.length < 1) return itemsToFilter;

              const filteredItems: CommandOutput[] = [];
              for (const cmd of itemsToFilter) {
                if (!cmd.command) continue;

                const mappedCommands = cmd.command.map((c) =>
                  c.delay ? "Delay" : (
                    DefaultCommandValueEnglish[c.transmitValue! - 1]
                  ),
                );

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
              <ListItem
                leading={hostIcon(<IonIcons name="infinite-outline" size={24} color={colorTheme.headerTextColor} />, "infinity")}
                trailing={<Switch value={commandLoop} onValueChange={(isOn) => { setCommandLoop(isOn) }} />}
                modifiers={rowBackground}
                colors={rowColors}
              >
                Loop Commands
              </ListItem>
            </FieldGroup.Section>

            <FieldGroup.Section>
              {filteredCommands.length > 0 ?
                filteredCommands.map((command) => Platform.OS === "ios" ? (
                  // the row runs the command, the eye is its own native button so it fires alone
                  <HStack spacing={20} modifiers={rowBackground} key={command.name}>
                    <SwiftButton
                      onPress={() => { if (!isPlayButtonDisabled(command)) handleCommandInteraction(command, getCommandAction(command)); }}
                      modifiers={[buttonStyle("plain")]}
                    >
                      <HStack modifiers={[contentShape(shapes.rectangle())]}>
                        <SwiftText modifiers={[foregroundStyle(getCommandTextColor(command))]}>{command.name}</SwiftText>
                        <Spacer />
                        <Image systemName={getPlayIconName(command) === "pause" ? "pause.fill" : "play.fill"} color={getCommandTextColor(command)} />
                      </HStack>
                    </SwiftButton>
                    <SwiftButton
                      label="Show Sequence"
                      systemImage={command.name === displayedCommand?.name ? "eye.slash" : "eye"}
                      onPress={() => {
                        if (command.name === displayedCommand?.name) {
                          setDisplayedCommand(null);
                        } else {
                          setDisplayedCommand(command);
                        }
                      }}
                      modifiers={[labelStyle("iconOnly"), buttonStyle("borderless"), imageScale("large"), tint(colorTheme.headerTextColor)]}
                    />
                  </HStack>
                ) : (
                  <ListItem
                    key={command.name}
                    onPress={() => { if (!isPlayButtonDisabled(command)) handleCommandInteraction(command, getCommandAction(command)); }}
                    trailing={androidIcons.length > 3 &&
                      <ComposeRow verticalAlignment="center">
                        <Icon
                          source={getPlayIconName(command) === "pause" ? androidIcons[1] : androidIcons[0]}
                          tint={getCommandTextColor(command)}
                          size={23}
                        />
                        <IconButton
                          onClick={() => {
                            if (command.name === displayedCommand?.name) {
                              setDisplayedCommand(null);
                            } else {
                              setDisplayedCommand(command);
                            }
                          }}
                        >
                          <Icon
                            source={command.name === displayedCommand?.name ? androidIcons[3] : androidIcons[2]}
                            tint={colorTheme.headerTextColor}
                            size={23}
                          />
                        </IconButton>
                      </ComposeRow>
                    }
                    modifiers={rowBackground}
                    colors={rowColors}
                  >
                    <Text textStyle={{ color: getCommandTextColor(command) }}>{command.name}</Text>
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

      <CommandSequenceBottomSheet
        visible={displayedCommand !== null}
        command={displayedCommand!}
        close={() => {
          setDisplayedCommand(null);
        }}
      />
    </View>
  );
}
