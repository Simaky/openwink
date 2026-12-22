import { useCallback, useEffect, useState } from "react";
import { Platform } from "react-native";
import IonIcons from "@expo/vector-icons/Ionicons";
import { BottomSheet, Button, Column, FieldGroup, Host, ListItem, RNHostView, Row, ScrollView, Switch, Text } from "@expo/ui";
import { Button as ComposeButton, FilledTonalButton, FilterChip } from "@expo/ui/jetpack-compose";
import { fillMaxWidth, weight } from "@expo/ui/jetpack-compose/modifiers";
import { buttonBorderShape, buttonStyle, controlSize, font, foregroundStyle, frame, labelStyle, listRowBackground, padding, scrollClipDisabled, scrollContentBackground, tint } from "@expo/ui/swift-ui/modifiers";
import { Button as SwiftButton, HStack, Image, Spacer, Text as SwiftText } from "@expo/ui/swift-ui";

import { ButtonBehaviors, CommandOutput, CustomButtonAction } from "../helper/Types";
import { useColorTheme } from "../hooks/useColorTheme";
import { CustomButtonFrequencyStore, CustomCommandStore, CustomOEMButtonStore } from "../Storage";
import { buttonBehaviorMap, countToEnglish } from "../helper/Constants";



type CustomButtonActionModalProps = {
  visible: boolean;
  action: CustomButtonAction;
  modalType: "edit" | "create";
  close: () => void;
  update: (action: CustomButtonAction) => void;
  delete: (action: CustomButtonAction) => void;
}
const MODAL_CATEGORIES = ["Frequently Used", "Left", "Right", "Both", "Macros"] as const;

export function CustomButtonActionModal(props: CustomButtonActionModalProps) {
  const { colorTheme, themeName } = useColorTheme();

  const [selectedAction, setSelectedAction] = useState(null as null | Exclude<ButtonBehaviors, "Default Behavior"> | CommandOutput);
  const [selectedCategory, setSelectedCategory] = useState("" as typeof MODAL_CATEGORIES[number]);
  const [filteredActions, setFilteredActions] = useState(null as null | (Exclude<ButtonBehaviors, "Default Behavior"> | CommandOutput)[]);
  const [macroLoop, setMacroLoop] = useState(false);

  const canSave = selectedAction !== null;

  useEffect(() => {
    if (!selectedAction)
      setMacroLoop(false);

    if (selectedCategory === "Frequently Used") {
      const frequents = CustomButtonFrequencyStore.getTopFive();
      const actions = frequents.map((data) => {
        const customCommand = CustomCommandStore.get(data.name);
        if (customCommand !== null) return customCommand;
        else return data.name;
      });
      setFilteredActions(actions as any[]);
    } else {
      const allActions = Object.keys(buttonBehaviorMap).slice(1);
      switch (selectedCategory) {
        case "Left":
          // shh
          setFilteredActions(allActions.filter(act => act.startsWith("Left") && !act.includes("Wave")) as any[]);
          break;
        case "Right":
          setFilteredActions(allActions.filter(act => act.startsWith("Right") && !act.includes("Wave")) as any[]);
          break;
        case "Both":
          setFilteredActions(allActions.filter(act => act.startsWith("Both") && !act.includes("Wave")) as any[]);
          break;
        case "Macros":
          // Waves, sleepy eye, and customs
          const customs = CustomCommandStore.getAll();
          setFilteredActions([...allActions.filter(act => act.includes("Wave") || act.includes("Sleepy")) as any[], ...customs]);
          break;
      }
    }
  }, [selectedCategory, selectedAction]);

  useEffect(() => {
    if (typeof selectedAction === "string") setMacroLoop(false);
  }, [selectedAction]);

  useEffect(() => {
    // Don't run on close
    if (!props.visible) return;

    setMacroLoop(Boolean(props.action.looping));

    if (props.action.behaviorHumanReadable !== "Default Behavior")
      if (props.action.customCommand)
        setSelectedAction(props.action.customCommand)
      else
        setSelectedAction(props.action.behaviorHumanReadable!);
    // Set category on open
    const act = props.action;

    if (act.behaviorHumanReadable) {
      if (act.behaviorHumanReadable.startsWith("Left") && !act.behaviorHumanReadable.includes("Wave"))
        setSelectedCategory("Left");
      else if (act.behaviorHumanReadable.startsWith("Right") && !act.behaviorHumanReadable.includes("Wave"))
        setSelectedCategory("Right");
      else if (act.behaviorHumanReadable.startsWith("Both") && !act.behaviorHumanReadable.includes("Wave"))
        setSelectedCategory("Both");
      else if (act.behaviorHumanReadable.includes("Wave") || act.behaviorHumanReadable.includes("Sleepy"))
        setSelectedCategory("Macros");
    } else if (act.customCommand)
      setSelectedCategory("Macros");
    else setSelectedCategory("Frequently Used");

  }, [props.action, props.visible]);


  const getBoxType = (action: Exclude<ButtonBehaviors, "Default Behavior"> | CommandOutput) => {
    if (typeof action === "string") {
      if (typeof selectedAction === "string") {
        if (action === selectedAction) return "radio-button-on-outline";
        else return "radio-button-off-outline";
      } else return "radio-button-off-outline";
    } else {
      if (typeof selectedAction !== "string") {
        if (action.name === selectedAction?.name) return "radio-button-on-outline";
        else return "radio-button-off-outline";
      } else return "radio-button-off-outline";
    }
  }

  const saveAction = useCallback(() => {
    if (selectedAction === null) return;

    // if (selectedAction)
    if (typeof selectedAction === "string") {
      props.update({
        presses: props.action.presses,
        behavior: buttonBehaviorMap[selectedAction],
        behaviorHumanReadable: selectedAction,
        looping: false,
      });
    } else {
      props.update({
        presses: props.action.presses,
        customCommand: selectedAction,
        looping: macroLoop,
      });
    }

    CustomButtonFrequencyStore.increment(selectedAction);
    props.close();
  }, [selectedAction, macroLoop, props.action.presses, props.update, props.close]);

  return (
    <Host
      style={{ position: "absolute" }}
      colorScheme={themeName === "crystalWhite" ? "light" : "dark"}
      seedColor={colorTheme.buttonColor}
    >
      <BottomSheet
        isPresented={props.visible}
        onDismiss={props.close}
        snapPoints={Platform.OS === "android" ? ["full"] : ["half", "full"]}
        containerColor={colorTheme.backgroundPrimaryColor}
        contentPadding={0}
      >
        <Column spacing={Platform.OS === "ios" ? 12 : 16} style={{ paddingTop: Platform.OS === "ios" ? 20 : 0, paddingBottom: Platform.OS === "ios" ? 20 : 24 }}>
          {
            Platform.OS === "android" ?
              <Text
                style={{ paddingHorizontal: 24 }}
                textStyle={{ fontSize: 22, fontWeight: "400", color: colorTheme.headerTextColor }}
              >
                {`${props.modalType === "edit" ? "Editing" : "Creating"} ${countToEnglish[props.action.presses]}`}
              </Text>
              : <HStack modifiers={[padding({ horizontal: 20 })]}>
                <SwiftText modifiers={[font({ textStyle: "title2", weight: "bold" }), foregroundStyle(colorTheme.headerTextColor)]}>
                  {`${props.modalType === "edit" ? "Editing" : "Creating"} ${countToEnglish[props.action.presses]}`}
                </SwiftText>
                <Spacer />
                <SwiftButton role="close" label="Close" systemImage="xmark" onPress={() => props.close()} modifiers={[labelStyle("iconOnly"), buttonStyle("glass"), buttonBorderShape("circle"), tint(colorTheme.headerTextColor)]} />
              </HStack>
          }

          {/* Sections: "Frequently Used", "Left", "Right", "Both", and "Macro/Custom" ??? */}
          <ScrollView direction="horizontal" showsIndicators={false} modifiers={Platform.OS === "ios" ? [scrollClipDisabled()] : undefined}>
            <Row spacing={8} style={{ paddingHorizontal: Platform.OS === "ios" ? 20 : 24 }}>
              {
                MODAL_CATEGORIES.map((category) => Platform.OS === "android" ? (
                  <FilterChip
                    key={category}
                    selected={category === selectedCategory}
                    onClick={() => setSelectedCategory(category)}
                    colors={{
                      containerColor: colorTheme.backgroundPrimaryColor,
                      labelColor: colorTheme.headerTextColor,
                      selectedContainerColor: colorTheme.buttonColor,
                      selectedLabelColor: colorTheme.buttonTextColor,
                      selectedLeadingIconColor: colorTheme.buttonTextColor,
                    }}
                  >
                    <FilterChip.Label>
                      <Text>{category}</Text>
                    </FilterChip.Label>
                  </FilterChip>
                ) : (
                  <Button
                    key={category}
                    modifiers={[buttonStyle(category === selectedCategory ? "glassProminent" : "glass")]}
                    onPress={() => setSelectedCategory(category)}
                  >
                    <Text modifiers={[foregroundStyle(category === selectedCategory ? colorTheme.buttonTextColor : colorTheme.headerTextColor)]}>{category}</Text>
                  </Button>
                ))
              }
            </Row>
          </ScrollView>

          <FieldGroup
            style={{ backgroundColor: Platform.OS === "android" ? colorTheme.backgroundPrimaryColor : undefined }}
            modifiers={Platform.OS === "android" ? [weight(1)] : [scrollContentBackground("hidden"), padding({ bottom: -120 })]}
          >
            {
              selectedCategory === "Macros" &&
              <FieldGroup.Section>
                <ListItem
                  trailing={<Switch value={macroLoop} onValueChange={(isOn) => setMacroLoop(isOn)} disabled={typeof selectedAction === "string"} />}
                  modifiers={Platform.OS === "ios" ? [listRowBackground(colorTheme.backgroundSecondaryColor)] : undefined}
                  colors={{ containerColor: colorTheme.backgroundSecondaryColor }}
                >
                  Macro Loop
                </ListItem>
                <FieldGroup.SectionFooter>
                  <Text textStyle={Platform.OS === "android" ? { fontSize: 14, color: colorTheme.disabledButtonColor } : undefined}>
                    {"Macro Loop mode is useful for continuous operation at meets or in similar situations. If enabled, when the button action is executed, the macro will run continuously until canceled by an additional button press.\n\nLoop mode is only compatible with custom macros."}
                  </Text>
                </FieldGroup.SectionFooter>
              </FieldGroup.Section>
            }

            <FieldGroup.Section>
              {
                filteredActions !== null ? (
                  filteredActions.map((action, i) => (
                    <ListItem
                      key={typeof action === "string" ? `${action}-${i}` : `${action.name}-${i}`}
                      onPress={() => setSelectedAction(action)}
                      trailing={
                        Platform.OS === "android" ?
                          <RNHostView matchContents>
                            <IonIcons name={getBoxType(action)} color={getBoxType(action) === "radio-button-on-outline" ? colorTheme.headerTextColor : colorTheme.disabledButtonColor} size={22} />
                          </RNHostView>
                          : getBoxType(action) === "radio-button-on-outline" ? <Image systemName="checkmark" color={colorTheme.headerTextColor} /> : undefined
                      }
                      modifiers={Platform.OS === "ios" ? [listRowBackground(colorTheme.backgroundSecondaryColor)] : undefined}
                      colors={{ containerColor: colorTheme.backgroundSecondaryColor }}
                    >
                      {
                        typeof action === "string" ?
                          action
                          : action.name
                      }
                    </ListItem>
                  ))
                ) : (
                  <ListItem modifiers={Platform.OS === "ios" ? [listRowBackground(colorTheme.backgroundSecondaryColor)] : undefined} colors={{ containerColor: colorTheme.backgroundSecondaryColor }}>
                    Something went wrong here...
                  </ListItem>
                )
              }
            </FieldGroup.Section>

            {
              Platform.OS === "ios" &&
              <FieldGroup.Section>
                <FieldGroup.SectionFooter>
                  <Spacer modifiers={[frame({ height: 100 })]} />
                </FieldGroup.SectionFooter>
              </FieldGroup.Section>
            }
          </FieldGroup>

          {
            Platform.OS === "android" ?
              <Column spacing={8} style={{ paddingHorizontal: 24 }}>
                <ComposeButton
                  modifiers={[fillMaxWidth()]}
                  enabled={canSave}
                  onClick={saveAction}
                  colors={{
                    containerColor: colorTheme.buttonColor,
                    contentColor: colorTheme.buttonTextColor,
                    disabledContainerColor: `${colorTheme.textColor}1F`,
                    disabledContentColor: `${colorTheme.textColor}61`,
                  }}
                >
                  <Text>Apply Action</Text>
                </ComposeButton>
                <FilledTonalButton
                  modifiers={[fillMaxWidth()]}
                  onClick={() => props.close()}
                  colors={{ containerColor: colorTheme.backgroundSecondaryColor, contentColor: colorTheme.headerTextColor }}
                >
                  <Text>Cancel</Text>
                </FilledTonalButton>
              </Column>
              : <Column spacing={8} style={{ paddingHorizontal: 20 }}>
                <Button modifiers={[buttonStyle("glassProminent"), controlSize("large")]} disabled={!canSave} onPress={saveAction}>
                  <Text modifiers={[font({ textStyle: "headline" }), foregroundStyle(canSave ? colorTheme.buttonTextColor : { type: "hierarchical", style: "tertiary" }), frame({ maxWidth: Infinity })]}>Apply Action</Text>
                </Button>
              </Column>
          }
        </Column>
      </BottomSheet>
    </Host>
  )
}