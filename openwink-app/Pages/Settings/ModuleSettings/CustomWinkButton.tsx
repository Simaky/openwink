import { useCallback, useEffect, useState } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import IonIcons from "@expo/vector-icons/Ionicons";
import { useFocusEffect, useNavigation, usePreventRemove } from "@react-navigation/native";
import { FieldGroup, Host, ListItem, RNHostView, Row, Slider, Spacer, Switch, Text as NativeText } from "@expo/ui";
import { buttonStyle, contentShape, disabled, foregroundStyle, imageScale, labelStyle, listRowBackground, scrollContentBackground, shapes, tint } from "@expo/ui/swift-ui/modifiers";
import { Button as SwiftButton, HStack, Spacer as SwiftSpacer, Text as SwiftText, VStack } from "@expo/ui/swift-ui";
import { fillMaxWidth } from "@expo/ui/jetpack-compose/modifiers";

import { CustomOEMButtonStore } from "../../../Storage";
import { CustomButtonAction, Presses } from "../../../helper/Types";
import { countToEnglish, buttonBehaviorMap, BehaviorEnum } from "../../../helper/Constants";
import { sleep } from "../../../helper/Functions";
import { TooltipHeader, CustomButtonActionModal, SettingsToolbar, UnsavedChangesModal } from "../../../Components";
import { useColorTheme } from "../../../hooks/useColorTheme";
import { useBleCommand } from "../../../Providers/BleCommandProvider";
import { useBleConnection } from "../../../Providers/BleConnectionProvider";
import { useBleMonitor } from "../../../Providers/BleMonitorProvider";

const MIN = 100;
const MAX = 750;



export function CustomWinkButton() {

  const { colorTheme, theme, themeName } = useColorTheme();

  const {
    setOEMButtonStatus,
    setOEMButtonHeadlightBypass,
    updateButtonDelay,
    updateOEMButtonPresets
  } = useBleCommand();

  const {
    buttonDelay,
    headlightBypass,
    oemCustomButtonEnabled,
  } = useBleMonitor();

  const navigation = useNavigation();


  const [modalType, setModalType] = useState("" as "edit" | "create");
  const [modalVisible, setModalVisible] = useState(false);

  const [actions, setActions] = useState([] as CustomButtonAction[]);
  const [storedActions, setStoredActions] = useState([] as CustomButtonAction[]);

  const [confirmationVisible, setConfirmationVisible] = useState(false);


  const [action, setAction] = useState({} as CustomButtonAction);

  const [min, setMin] = useState(Math.min(MAX, buttonDelay));

  useEffect(() => {
    setMin(Math.min(MAX, buttonDelay));
  }, [buttonDelay]);

  const { isConnected } = useBleConnection();
  // const isConnected = true;

  const checkActionsDiffer = useCallback(() => {
    if (storedActions.length !== actions.length) return true;

    for (let i = 0; i < storedActions.length; i++) {
      if (storedActions[i].behaviorHumanReadable !== actions[i].behaviorHumanReadable) return true;
      else if (storedActions[i].looping !== actions[i].looping) return true;
      else if (storedActions[i].customCommand && actions[i].customCommand && storedActions[i].customCommand?.name !== actions[i].customCommand?.name) return true;
    }

    return false;

  }, [storedActions, actions]);


  const hasUnsavedChanges = (
    buttonDelay !== min || checkActionsDiffer()
  );

  usePreventRemove(hasUnsavedChanges && !confirmationVisible, () => setConfirmationVisible(true));

  const fetchActionsFromStorage = () => {
    const storedActions = CustomOEMButtonStore.getAll();
    if (storedActions !== null && storedActions.length > 0) {
      const acts = storedActions.sort((a, b) => a.presses - b.presses);
      setActions(acts.map((a) => ({ ...a })));
      setStoredActions(acts.map((a) => ({ ...a })));
    } else {
      setActions([]);
      setStoredActions([]);
    }
  }

  useFocusEffect(useCallback(() => {
    fetchActionsFromStorage();
  }, []));

  const updateButtonActionLocal = (action: CustomButtonAction) => {
    setActions((old) => {
      const newVals = old.toSpliced(action.presses - 1, 1, action);
      return newVals;
    });
  }

  const saveValues = useCallback(async () => {
    await updateButtonDelay(min);

    for (let i = 0; i < actions.length && i < 8; i++) {
      const btnAction = actions[i];
      await updateOEMButtonPresets(btnAction.presses, btnAction);
    }

    for (let i = 7; i >= actions.length; i--) {
      await updateOEMButtonPresets((i + 1) as Presses, null);
    }

    fetchActionsFromStorage();
  }, [actions, min]);

  const deleteButtonActionLocal = (action: CustomButtonAction) => {

    setActions((old) => {
      const newActions = old.toSpliced(action.presses - 1, 1);
      for (let i = 0; i < newActions.length; i++)
        newActions[i] = { ...newActions[i], presses: (i + 1) as Presses };

      return newActions;
    });
  }

  const rowBackground = Platform.OS === "ios" ? [listRowBackground(colorTheme.backgroundSecondaryColor)] : undefined;
  const rowColors = { containerColor: colorTheme.backgroundSecondaryColor, supportingContentColor: `${colorTheme.textColor}99` };
  // ios wraps row icons itself, compose stretches them unless hosted
  const hostIcon = (icon: React.ReactElement) => Platform.OS === "android" ? <RNHostView matchContents>{icon}</RNHostView> : icon;
  // compose rows take the theme colour from a list item, swiftui rows from the modifier
  const controlRow = (control: React.ReactElement) => Platform.OS === "android" ? <ListItem colors={rowColors}>{control}</ListItem> : control;
  const sectionTitle = { fontSize: 16, fontFamily: "IBMPlexSans_500Medium" };

  return (
    <>
      <View style={{ flex: 1, backgroundColor: colorTheme.backgroundPrimaryColor }}>
        <Host
          style={{ flex: 1 }}
          colorScheme={themeName === "crystalWhite" ? "light" : "dark"}
          seedColor={colorTheme.buttonColor}
        >
          <FieldGroup
            style={{ backgroundColor: colorTheme.backgroundPrimaryColor }}
            modifiers={Platform.OS === "ios" ? [scrollContentBackground("hidden")] : undefined}
          >
            {/* MAIN Custom Retractor Button Toggle */}
            <FieldGroup.Section>
              <ListItem
                trailing={<Switch value={oemCustomButtonEnabled} disabled={!isConnected} onValueChange={async (isOn) => await setOEMButtonStatus(isOn ? "enable" : "disable")} />}
                modifiers={rowBackground}
                colors={rowColors}
              >
                {`Custom Button ${oemCustomButtonEnabled ? "Enabled" : "Disabled"}`}
              </ListItem>
            </FieldGroup.Section>

            {/* Bypass enable switch */}
            <FieldGroup.Section>
              <FieldGroup.SectionHeader>
                <RNHostView matchContents>
                  <TooltipHeader
                    tooltipContent={
                      <Text style={theme.tooltipContainerText}>
                        Bypass mode allows Custom Button Actions to be used while headlights are switched on.{"\n"}
                        Note: A single press while lights are switched on will raise the headlights.
                      </Text>
                    }
                    tooltipTitle="Headlights Bypass"
                    titleStyle={sectionTitle}
                    iconStyle={{ marginTop: 0 }}
                  />
                </RNHostView>
              </FieldGroup.SectionHeader>

              <ListItem
                trailing={<Switch value={headlightBypass} disabled={!isConnected || !oemCustomButtonEnabled} onValueChange={async (isOn) => await setOEMButtonHeadlightBypass(isOn)} />}
                modifiers={rowBackground}
                colors={rowColors}
              >
                {`Headlights Bypass ${headlightBypass ? "Enabled" : "Disabled"}`}
              </ListItem>
            </FieldGroup.Section>

            {/* Press Interval */}
            <FieldGroup.Section>
              <FieldGroup.SectionHeader>
                <RNHostView matchContents>
                  <TooltipHeader
                    tooltipContent={
                      <Text style={theme.tooltipContainerText}>
                        Maximum time allowed between retractor button presses
                        before a sequence takes effect. Between 250ms and 500ms
                        is recommended.
                      </Text>
                    }
                    tooltipTitle="Press Interval"
                    titleStyle={sectionTitle}
                    iconStyle={{ marginTop: 0 }}
                  />
                </RNHostView>
              </FieldGroup.SectionHeader>

              {controlRow(
                <Slider
                  value={min}
                  min={MIN}
                  max={MAX}
                  onValueChange={(value) => setMin(Math.round(value))}
                  disabled={!isConnected || !oemCustomButtonEnabled}
                  modifiers={rowBackground}
                />
              )}

              <FieldGroup.SectionFooter>
                <Row modifiers={Platform.OS === "android" ? [fillMaxWidth()] : undefined}>
                  <NativeText textStyle={{ color: `${colorTheme.textColor}99` }}>Shorter</NativeText>
                  <Spacer flexible />
                  <NativeText textStyle={{ color: `${colorTheme.textColor}99` }}>{`${min} ms`}</NativeText>
                  <Spacer flexible />
                  <NativeText textStyle={{ color: `${colorTheme.textColor}99` }}>Longer</NativeText>
                </Row>
              </FieldGroup.SectionFooter>
            </FieldGroup.Section>

            {/* Button Actions */}
            <FieldGroup.Section>
              <FieldGroup.SectionHeader>
                <RNHostView matchContents>
                  <TooltipHeader
                    tooltipContent={
                      <Text style={theme.tooltipContainerText}>
                        List of actions certain sequences of button presses will activate.
                        The default single button press cannot be adjusted for safety reasons.
                      </Text>
                    }
                    tooltipTitle="Button Actions"
                    titleStyle={sectionTitle}
                    iconStyle={{ marginTop: 0 }}
                  />
                </RNHostView>
              </FieldGroup.SectionHeader>

              {
                actions.length > 0 ?
                  actions.map((action) => Platform.OS === "ios" ? (
                    // the row edits, the x is its own native button so it fires alone
                    <HStack
                      spacing={20}
                      modifiers={[listRowBackground(colorTheme.backgroundSecondaryColor), disabled(!isConnected || !oemCustomButtonEnabled)]}
                      key={`${action.presses}-${action.customCommand ? action.customCommand.name : action.behaviorHumanReadable}`}
                    >
                      <SwiftButton
                        onPress={() => {
                          setModalType("edit");
                          setAction(action);
                          setModalVisible(true);
                        }}
                        modifiers={[buttonStyle("plain")]}
                      >
                        <HStack modifiers={[contentShape(shapes.rectangle())]}>
                          <VStack alignment="leading" spacing={2}>
                            <SwiftText>{countToEnglish[action.presses]}</SwiftText>
                            <SwiftText modifiers={[foregroundStyle({ type: "hierarchical", style: "secondary" })]}>
                              {action.customCommand ? (action.customCommand.name || "Deleted Command") : action.behaviorHumanReadable}
                            </SwiftText>
                          </VStack>
                          <SwiftSpacer />
                        </HStack>
                      </SwiftButton>
                      <SwiftButton
                        label="Delete"
                        systemImage="xmark"
                        onPress={() => deleteButtonActionLocal(action)}
                        modifiers={[labelStyle("iconOnly"), buttonStyle("borderless"), imageScale("large"), tint(colorTheme.headerTextColor)]}
                      />
                    </HStack>
                  ) : (
                    <ListItem
                      key={`${action.presses}-${action.customCommand ? action.customCommand.name : action.behaviorHumanReadable}`}
                      onPress={(!isConnected || !oemCustomButtonEnabled) ? undefined : () => {
                        setModalType("edit");
                        setAction(action);
                        setModalVisible(true);
                      }}
                      supportingText={action.customCommand ? (action.customCommand.name || "Deleted Command") : action.behaviorHumanReadable}
                      trailing={hostIcon(
                        <Pressable
                          disabled={(!isConnected || !oemCustomButtonEnabled)}
                          onPress={() => deleteButtonActionLocal(action)}
                          hitSlop={10}
                        >
                          {
                            ({ pressed }) => (
                              <IonIcons
                                color={(!isConnected || !oemCustomButtonEnabled) ?
                                  colorTheme.disabledButtonColor :
                                  pressed ?
                                    colorTheme.buttonColor :
                                    colorTheme.textColor}
                                name="close" size={21}
                              />
                            )
                          }
                        </Pressable>
                      )}
                      modifiers={rowBackground}
                      colors={rowColors}
                    >
                      {countToEnglish[action.presses]}
                    </ListItem>
                  ))
                  : (
                    <ListItem
                      supportingText="Create one now!"
                      modifiers={rowBackground}
                      colors={rowColors}
                    >
                      No Actions Created
                    </ListItem>
                  )
              }

              {
                hasUnsavedChanges ?
                  <FieldGroup.SectionFooter>
                    <NativeText textStyle={{ color: "#FFBF00E0" }}>Warning: Unsaved Changes</NativeText>
                  </FieldGroup.SectionFooter>
                  : null
              }
            </FieldGroup.Section>

            {/* Create New */}
            <FieldGroup.Section>
              <ListItem
                onPress={(!isConnected || !oemCustomButtonEnabled || actions.length >= 8) ? undefined : () => {
                  setAction(
                    {
                      looping: false,
                      presses: (actions.length > 0 ? actions[actions.length - 1].presses + 1 : 1) as Presses,
                      behavior: null,
                      behaviorHumanReadable: null,
                      customCommand: undefined,
                    });
                  setModalType("create");
                  setModalVisible(true);
                }}
                leading={hostIcon(<IonIcons size={22} name="add" color={(!isConnected || !oemCustomButtonEnabled || actions.length >= 8) ? colorTheme.disabledButtonColor : colorTheme.headerTextColor} />)}
                modifiers={rowBackground}
                colors={rowColors}
              >
                <NativeText textStyle={(!isConnected || !oemCustomButtonEnabled || actions.length >= 8) ? { color: colorTheme.disabledButtonColor } : undefined}>
                  Create New Action
                </NativeText>
              </ListItem>
            </FieldGroup.Section>
          </FieldGroup>
        </Host>


        <SettingsToolbar
          reset={() => {
            setMin(buttonDelay);
            fetchActionsFromStorage();
          }}
          resetText="Discard"
          save={saveValues}
          saveText="Save Changes"
          disabled={!isConnected || !hasUnsavedChanges}
        />

      </View>

      <CustomButtonActionModal
        visible={modalVisible}
        close={() => {
          setModalVisible(false);
          setAction({} as CustomButtonAction);
        }}
        modalType={modalType}
        update={updateButtonActionLocal}
        delete={deleteButtonActionLocal}
        action={action}
      />

      <UnsavedChangesModal
        cancel={() => setConfirmationVisible(false)}
        visible={confirmationVisible}
        discardChanges={() => {
          setMin(buttonDelay);
          fetchActionsFromStorage();
          navigation.goBack();
        }}
        saveChanges={async () => {
          await saveValues();
          navigation.goBack();
        }}
      />
    </>
  )

}
