
import { FlatList, ImageSourcePropType, Modal, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import IonIcons from "@expo/vector-icons/Ionicons";
import { SymbolView } from "expo-symbols";
import { useFocusEffect, usePreventRemove } from "@react-navigation/native";
import DragList, { DragListRenderItemInfo } from 'react-native-draglist';
import Toast from "react-native-toast-message";
import { Button, Column, Host, Row, Text as NativeText, TextInput, useNativeState } from "@expo/ui";
import { buttonBorderShape, buttonStyle, controlSize, disabled, foregroundStyle, frame, imageScale, labelStyle, tint } from "@expo/ui/swift-ui/modifiers";
import { weight } from "@expo/ui/jetpack-compose/modifiers";
import { Button as ComposeButton, FilledTonalButton, Icon, IconButton } from "@expo/ui/jetpack-compose";
import { Button as SwiftButton } from "@expo/ui/swift-ui";


import { useColorTheme } from "../../../hooks/useColorTheme";
import {
  TooltipHeader,
  ConfirmationModal,
  ComponentModal,
  UnsavedChangesModal
} from "../../../Components";
import { AUX_ID, AuxButtonStore, CustomCommandStore, CustomOEMButtonStore } from "../../../Storage";
import { DefaultCommandValue, DefaultCommandValueEnglish, MAX_CUSTOM_CMD_SEQUENCE_LENGTH } from "../../../helper/Constants";
import { CommandInput, CommandOutput } from "../../../helper/Types";
import { useBleCommand } from "../../../Providers/BleCommandProvider";
import { useBleConnection } from "../../../Providers/BleConnectionProvider";
import { useBleMonitor } from "../../../Providers/BleMonitorProvider";


export enum ModifyType {
  EDIT,
  CREATE,
}

interface IModifyViewProps {
  type: ModifyType;
  commandName: string;
  onDiscard: () => void;
  onSave: () => void;
}

type CommandChangeData =
  | { name: string }
  | { addCommand: CommandInput }
  | { editCommand: { index: number; command: CommandInput } }
  | { removeCommand: number }
  | { moveCommand: { from: number; to: number } };

export function ModifyView({ type, commandName, onDiscard, onSave }: IModifyViewProps) {
  const { colorTheme, theme, themeName } = useColorTheme();
  const insets = useSafeAreaInsets();
  const { updateOEMButtonPresets, setAuxButton } = useBleCommand();
  const { setAux1Action, setAux2Action } = useBleMonitor();
  const { isConnected } = useBleConnection();
  const [cmdName, setCommandName] = useState("");
  const [command, setCommand] = useState({ name: "", command: [] } as CommandOutput);
  const [undoLog, setUndoLog] = useState([] as Array<CommandOutput>)
  const [confirmationVisible, setConfirmationVisible] = useState(false);
  const [addComponentVisible, setAddComponentVisible] = useState(false);

  const [addComponentInitialValue, setAddComponentInitialValue] = useState(null as { delay?: number; action?: DefaultCommandValue } | null);
  const [editIndex, setEditIndex] = useState(0);
  const [androidIcon, setAndroidIcon] = useState(null as ImageSourcePropType | null);
  // native field keeps its own text, set it when the name changes from outside
  const nameState = useNativeState("");

  useEffect(() => {
    if (Platform.OS !== "android") return;
    IonIcons.getImageSource("close", 24, colorTheme.headerTextColor).then((icon) => setAndroidIcon(icon as ImageSourcePropType));
  }, []);

  useFocusEffect(useCallback(() => {
    const cmd = CustomCommandStore.get(commandName);
    if (cmd !== null) {
      setCommand(cmd);
      setCommandName(cmd.name);
      nameState.value = cmd.name;
      setUndoLog([cmd]);
    } else setUndoLog([]);
  }, [commandName]));

  const discardChanges = () => {
    setCommand({ name: "", command: [] });
    setCommandName("");
    nameState.value = "";
    setUndoLog([]);
    onDiscard();
  }

  const saveCommand = useCallback(async () => {
    const untitledKeys = CustomCommandStore.getKeys((key) => key.toLowerCase().includes("untitled")).map(k => k.split(" ")[1]);
    const parsed = untitledKeys.length > 0 ? untitledKeys.map(k => parseInt(k)).filter(n => !isNaN(n)) : [0];
    const keyCounter = (parsed.length > 0 ? Math.max(...parsed) : 0) + 1;

    const resolvedName = cmdName.length < 1 ? `Untitled ${keyCounter}` : cmdName;
    const finalCommand: CommandOutput = {
      name: resolvedName,
      command: command.command ?? [],
    };

    if ((commandName.length < 1 || commandName !== finalCommand.name) && CustomCommandStore.get(finalCommand.name) !== null) {
      Toast.show({
        type: "error",
        text1: "Duplicate Command Name",
        text2: `A command named "${finalCommand.name}" already exists.`,
        visibilityTime: 3000,
      });
      return;
    }

    // If this view was opened with a pre-existing command name (editing)
    if (commandName.length >= 1)
      CustomCommandStore.editCommand(commandName, finalCommand.name, finalCommand.command!);
    else
      CustomCommandStore.saveCommand(finalCommand.name, finalCommand.command!);

    setUndoLog([]);
    onSave();

    const targetName = commandName.length >= 1 ? commandName : finalCommand.name;

    // UPDATE POTENTIAL CUSTOM BUTTON ACTION
    const allCustomButtons = CustomOEMButtonStore.getAllBy((press) => press.customCommand !== undefined);
    const matchingOEMButtons = allCustomButtons.filter(
      (v) => v.customCommand?.name === targetName
    );

    for (const btnAction of matchingOEMButtons) {
      CustomOEMButtonStore.set(btnAction.presses, finalCommand);

      // After set, if connected, send to device for update
      if (isConnected) {
        const looping = CustomOEMButtonStore.getLooping(btnAction.presses);
        await updateOEMButtonPresets(btnAction.presses, {
          looping,
          presses: btnAction.presses,
          customCommand: finalCommand,
        });
      }
    }

    // UPDATE POTENTIAL AUX BUTTON ACTION
    for (const auxId of [AUX_ID.AUX1, AUX_ID.AUX2]) {
      const auxAction = AuxButtonStore.getAuxButtonAction(auxId);
      if (typeof auxAction === "object" && auxAction.name === targetName) {
        AuxButtonStore.setAuxButtonAction(auxId, finalCommand);
        if (auxId === AUX_ID.AUX1) {
          setAux1Action(finalCommand);
        } else {
          setAux2Action(finalCommand);
        }

        if (isConnected) {
          const loop = AuxButtonStore.getAuxButtonLoop(auxId);
          const switchType = AuxButtonStore.getAuxButtonType(auxId);
          await setAuxButton(auxId, finalCommand, loop, switchType);
        }
      }
    }
  }, [commandName, command, cmdName, isConnected, updateOEMButtonPresets, setAuxButton, setAux1Action, setAux2Action, onSave]);

  const renderDragItem = useCallback(
    ({ isActive, item, index, onDragEnd, onDragStart, separators }: DragListRenderItemInfo<CommandInput>) => {
      const itemIndex = index;

      return (
        <Fragment
          key={`${item.transmitValue}-${item.delay}-${itemIndex}`}>

          {/* same shape as the native list rows, grouped with the add row below */}
          <View style={{
            display: "flex",
            flexDirection: "row",
            width: "100%",
            alignItems: "center",
            justifyContent: "space-between",
            paddingLeft: 16,
            paddingRight: Platform.OS === "ios" ? 18 : 4,
            marginBottom: Platform.OS === "ios" ? 0 : 2,
            backgroundColor: isActive ? colorTheme.dropdownColor : colorTheme.backgroundSecondaryColor,
            borderTopLeftRadius: itemIndex === 0 ? (Platform.OS === "ios" ? 26 : 20) : (Platform.OS === "ios" ? 0 : 4),
            borderTopRightRadius: itemIndex === 0 ? (Platform.OS === "ios" ? 26 : 20) : (Platform.OS === "ios" ? 0 : 4),
            borderBottomLeftRadius: Platform.OS === "ios" ? 0 : 4,
            borderBottomRightRadius: Platform.OS === "ios" ? 0 : 4,
            borderTopWidth: Platform.OS === "ios" && itemIndex > 0 ? StyleSheet.hairlineWidth : 0,
            borderColor: `${colorTheme.textColor}26`,
            height: Platform.OS === "ios" ? 52 : 56,
          }}
          >
            {/* Up down re-order button */}
            <View style={{
              flex: 1,
              alignSelf: "stretch",
              display: "flex",
              flexDirection: "row",
              alignItems: "center",
              columnGap: 15,
            }}>
              {
                (command.command?.length ?? 0) > 1 ?

                  <Pressable
                    onPressIn={onDragStart}
                    onPressOut={onDragEnd}
                    hitSlop={10}
                  >
                    {
                      ({ pressed }) =>
                        Platform.OS === "ios" ?
                          <SymbolView name="line.3.horizontal" size={22} tintColor={pressed ? colorTheme.buttonColor : `${colorTheme.textColor}66`} />
                          : <MaterialIcons name="drag-indicator" size={23} color={pressed ? colorTheme.buttonColor : colorTheme.headerTextColor} />
                    }
                  </Pressable>
                  :
                  <></>
              }

              <Pressable
                style={{ flex: 1, alignSelf: "stretch", justifyContent: "center" }}
                android_ripple={{ color: `${colorTheme.textColor}1F` }}
                onPress={() => {
                  setEditIndex(itemIndex!);
                  setAddComponentInitialValue({ action: item.transmitValue, delay: item.delay });
                  setAddComponentVisible(true);
                }}
              >
                {({ pressed }) => (
                  <Text style={{
                    color: pressed && Platform.OS === "ios" ? colorTheme.buttonColor : colorTheme.headerTextColor,
                    fontSize: Platform.OS === "ios" ? 17 : 16,
                  }}>
                    {
                      item.delay ? `${item.delay} ms Delay` : DefaultCommandValueEnglish[item.transmitValue! - 1]
                    }
                  </Text>
                )}
              </Pressable>
            </View>

            <Host
              matchContents
              colorScheme={themeName === "crystalWhite" ? "light" : "dark"}
              seedColor={colorTheme.buttonColor}
            >
              {
                Platform.OS === "ios" ? (
                  <SwiftButton
                    label="Remove"
                    systemImage="xmark"
                    onPress={() => handleCommandChange({ removeCommand: itemIndex! })}
                    modifiers={[labelStyle("iconOnly"), buttonStyle("borderless"), imageScale("large"), tint(colorTheme.headerTextColor)]}
                  />
                ) : (
                  androidIcon ?
                    <IconButton onClick={() => handleCommandChange({ removeCommand: itemIndex! })}>
                      <Icon source={androidIcon} tint={colorTheme.headerTextColor} size={24} />
                    </IconButton>
                    : <></>
                )
              }
            </Host>

          </View>
        </Fragment>
      )
    }, [command, colorTheme, androidIcon]
  )

  const handleCommandChange = (changeData: CommandChangeData) => {
    setUndoLog((old) => [...old, command]);

    setCommand((oldCommand) => {
      const currentSeq = oldCommand.command ?? [];

      if ("name" in changeData)
        return { ...oldCommand, name: changeData.name };

      if ("addCommand" in changeData) {
        if (currentSeq.length >= MAX_CUSTOM_CMD_SEQUENCE_LENGTH)
          return oldCommand;
        return { ...oldCommand, command: [...currentSeq, changeData.addCommand] };
      }

      if ("removeCommand" in changeData && changeData.removeCommand >= 0)
        return { ...oldCommand, command: currentSeq.toSpliced(changeData.removeCommand, 1) };

      if ("moveCommand" in changeData) {
        const cmdArr = [...currentSeq];
        const c = cmdArr.splice(changeData.moveCommand.from, 1)[0];
        cmdArr.splice(changeData.moveCommand.to, 0, c);
        return { ...oldCommand, command: cmdArr };
      }

      if ("editCommand" in changeData) {
        const modified = currentSeq.toSpliced(changeData.editCommand.index, 1);
        modified.splice(changeData.editCommand.index, 0, changeData.editCommand.command);
        return { ...oldCommand, command: modified };
      }

      return oldCommand;
    });
  };

  const undo = () => {
    const lastCommandState = undoLog.at(-1);
    if (!lastCommandState) return;

    setUndoLog((old) => old.slice(0, -1));
    setCommandName(lastCommandState.name);
    nameState.value = lastCommandState.name;
    setCommand(lastCommandState);
  }

  // Command length needs to be longer than 1 comamnd, otherwise it doesnt make sense to create
  const canSave = command.command && command.command.length > 1;
  const canUndo = commandName ? undoLog.length > 1 : undoLog.length > 0;

  const listRef = useRef<FlatList<CommandInput> | null>(null);
  useEffect(() => {
    const len = command.command?.length ?? 0;
    listRef.current?.scrollToEnd({ animated: false });
    listRef.current?.scrollToOffset({ offset: (56 + 15) * len });
  }, [command.command?.length]);

  const [unsavedChangesModalOpen, setUnsavedChangesModalOpen] = useState(false);

  const backWithSaveChanges = () => {
    // If changes have been made in any capacity
    if (canUndo || cmdName !== command.name) {
      setUnsavedChangesModalOpen(true);
      // Spawn confirmation modal
      return;
    } else
      discardChanges();
  }

  usePreventRemove(true, backWithSaveChanges);

  // ios stretches with a flexible frame, compose with weight
  const fill = Platform.OS === "ios" ? [frame({ maxWidth: Infinity })] : [weight(1)];
  const toolbarIcon = (color: string) => [labelStyle("iconOnly"), buttonStyle("glass"), buttonBorderShape("circle"), controlSize("large"), tint(color)];
  // compose takes the button colours from the theme
  const toolbarColors = (primary: boolean) => ({
    containerColor: primary ? colorTheme.buttonColor : colorTheme.backgroundSecondaryColor,
    contentColor: primary ? colorTheme.buttonTextColor : colorTheme.headerTextColor,
    disabledContainerColor: `${colorTheme.textColor}1F`,
    disabledContentColor: `${colorTheme.textColor}61`,
  });


  return (
    <View style={[theme.container, Platform.OS === "ios" && { paddingLeft: 20, paddingRight: 20, paddingBottom: 0 }]}>
      {/* MAIN Modify VIEW */}

      <View style={{
        width: "100%",
        display: "flex",
        flexDirection: "column",
        rowGap: 8,
        marginTop: 10,
      }}>

        <TooltipHeader
          tooltipContent={
            <Text style={theme.tooltipContainerText}>
              Give your command sequence a memorable name so you can use it quickly from the preset screen, or add it as a button press sequence!
            </Text>
          }
          tooltipTitle="Command Name"
          titleStyle={{ marginLeft: 16 }}
        />
        <Host
          matchContents={{ vertical: true }}
          style={{ width: "100%" }}
          colorScheme={themeName === "crystalWhite" ? "light" : "dark"}
          seedColor={colorTheme.buttonColor}
        >
          <TextInput
            value={nameState}
            onBlur={() => {
              if (cmdName !== command.name) {
                handleCommandChange({ name: cmdName });
              }
            }}
            maxLength={16}
            onChangeText={(text) => { setCommandName(text); }}
            placeholder="Enter command name..."
            placeholderTextColor={colorTheme.disabledButtonColor}
            textStyle={{ color: colorTheme.textColor }}
            style={{ width: "100%", backgroundColor: colorTheme.backgroundSecondaryColor, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 14 }}
          />
        </Host>

      </View>


      <TooltipHeader
        tooltipContent={
          <Text style={theme.tooltipContainerText}>
            Add individual action components to give your sequence a unique, personalized style.
          </Text>
        }
        tooltipTitle="Command Components"
        titleStyle={{ marginLeft: 16 }}
      />


      <View style={{ flex: 1, width: "100%" }}>
        <DragList
          containerStyle={{ flex: 1, width: "100%" }}
          style={{ width: "100%", flex: 1 }}
          contentContainerStyle={{
            width: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "flex-start",
            paddingBottom: 85 + insets.bottom,
          }}

          scrollEnabled
          ref={listRef}
          ListFooterComponent={
            <Pressable
              disabled={(command.command?.length ?? 0) >= MAX_CUSTOM_CMD_SEQUENCE_LENGTH}
              onPress={() => { setAddComponentInitialValue(null); setAddComponentVisible(true); }}
              android_ripple={{ color: `${colorTheme.textColor}1F` }}
              style={({ pressed }) => ({
                display: "flex",
                width: "100%",
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                paddingLeft: 16,
                paddingRight: 16,
                height: Platform.OS === "ios" ? 52 : 56,
                overflow: "hidden",
                backgroundColor: pressed && Platform.OS === "ios" ? colorTheme.dropdownColor : colorTheme.backgroundSecondaryColor,
                borderTopLeftRadius: (command.command?.length ?? 0) > 0 ? (Platform.OS === "ios" ? 0 : 4) : (Platform.OS === "ios" ? 26 : 20),
                borderTopRightRadius: (command.command?.length ?? 0) > 0 ? (Platform.OS === "ios" ? 0 : 4) : (Platform.OS === "ios" ? 26 : 20),
                borderBottomLeftRadius: Platform.OS === "ios" ? 26 : 20,
                borderBottomRightRadius: Platform.OS === "ios" ? 26 : 20,
                borderTopWidth: Platform.OS === "ios" && (command.command?.length ?? 0) > 0 ? StyleSheet.hairlineWidth : 0,
                borderColor: `${colorTheme.textColor}26`,
              })}
              key={"custom-command-add"}
            >
              <Text
                style={{
                  color: (command.command?.length ?? 0) >= MAX_CUSTOM_CMD_SEQUENCE_LENGTH ? colorTheme.disabledButtonColor : colorTheme.headerTextColor,
                  fontSize: Platform.OS === "ios" ? 17 : 16,
                }}
              >
                Add Component
              </Text>
              {
                Platform.OS === "ios" ?
                  <SymbolView name="plus" tintColor={(command.command?.length ?? 0) >= MAX_CUSTOM_CMD_SEQUENCE_LENGTH ? colorTheme.disabledButtonColor : colorTheme.headerTextColor} size={20} />
                  : <IonIcons name="add" color={(command.command?.length ?? 0) >= MAX_CUSTOM_CMD_SEQUENCE_LENGTH ? colorTheme.disabledButtonColor : colorTheme.headerTextColor} size={24} />
              }
            </Pressable>
          }
          data={command.command ?? []}
          keyExtractor={(item, index) => `${item.delay}-${item.transmitValue}-${index}`}
          renderItem={renderDragItem}
          onReordered={(from, to) => { handleCommandChange({ moveCommand: { from, to } }); }}
        />

      </View>

      {/* Modify TOOLBAR FOOTER */}
      <View style={{
        zIndex: 10,
        position: "absolute",
        bottom: 0,
        padding: Platform.OS === "ios" ? 20 : 15,
        paddingBottom: 10 + insets.bottom,
        backgroundColor: Platform.OS === "ios" ? undefined : colorTheme.backgroundPrimaryColor,
        left: 0,
        right: 0,
      }}>
        <Host
          matchContents={{ vertical: true }}
          colorScheme={themeName === "crystalWhite" ? "light" : "dark"}
          seedColor={colorTheme.buttonColor}
        >
          <Row spacing={10}>
            {
              Platform.OS === "android" ?
                <>
                  <ComposeButton modifiers={fill} enabled={!!canSave} onClick={saveCommand} colors={toolbarColors(true)}>
                    <NativeText>Save</NativeText>
                  </ComposeButton>
                  <FilledTonalButton modifiers={fill} enabled={canUndo} onClick={undo} colors={toolbarColors(false)}>
                    <NativeText>Undo</NativeText>
                  </FilledTonalButton>
                  <FilledTonalButton modifiers={fill} onClick={() => setConfirmationVisible(true)} colors={toolbarColors(false)}>
                    <NativeText>Discard</NativeText>
                  </FilledTonalButton>
                </>
                : <>
                  <SwiftButton
                    label="Discard"
                    systemImage="xmark"
                    onPress={() => setConfirmationVisible(true)}
                    modifiers={toolbarIcon(colorTheme.headerTextColor)}
                  />
                  <SwiftButton
                    label="Undo"
                    systemImage="arrow.uturn.backward"
                    onPress={undo}
                    modifiers={[...toolbarIcon(colorTheme.headerTextColor), disabled(!canUndo)]}
                  />

                  <Column modifiers={fill}>
                    <Button
                      style={{ width: "100%" }}
                      modifiers={[buttonStyle("glassProminent"), controlSize("large")]}
                      disabled={!canSave}
                      onPress={saveCommand}
                    >
                      <NativeText modifiers={[frame({ maxWidth: Infinity }), foregroundStyle(!canSave ? { type: "hierarchical", style: "tertiary" } : colorTheme.buttonTextColor)]}>Save</NativeText>
                    </Button>
                  </Column>
                </>
            }
          </Row>
        </Host>
      </View>

      <ConfirmationModal
        visible={confirmationVisible}
        onRequestClose={() => setConfirmationVisible(false)}
        onConfirm={discardChanges}
        animationType="fade"
        header={"Are you sure?"}
        body={
          `Are you sure you want to discard changes made to ${commandName ? commandName : "this command"}? Any unsaved changes will be lost.`
        }
        cancelButton="Cancel"
        confirmButton={"Discard Changes"}
      />

      <ComponentModal
        onRequestClose={() => { setAddComponentInitialValue(null); setAddComponentVisible(false); }}
        initialValue={addComponentInitialValue}
        visible={addComponentVisible}
        onSelect={({ action, delay }) => {
          if (addComponentInitialValue !== null)
            handleCommandChange({
              editCommand: {
                command: { transmitValue: action, delay, },
                index: editIndex
              }
            })
          else
            handleCommandChange({
              addCommand: {
                delay: (delay && delay > 0) ? delay : undefined,
                transmitValue: action,
              }
            });
          setAddComponentInitialValue(null);
          setAddComponentVisible(false);
        }}
      />

      <UnsavedChangesModal
        cancel={() => setUnsavedChangesModalOpen(false)}
        discardChanges={() => { setUnsavedChangesModalOpen(false); discardChanges(); }}
        saveChanges={() => { saveCommand(); setUnsavedChangesModalOpen(false); }}
        visible={unsavedChangesModalOpen}
      />

    </View>
  )
}