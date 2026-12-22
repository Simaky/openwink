import { useCallback, useEffect, useMemo, useState } from "react";
import { Platform, Pressable, TextInput, View } from "react-native";
import IonIcons from "@expo/vector-icons/Ionicons";
import { SymbolView } from "expo-symbols";
import { BottomSheet, Button, Column, FieldGroup, Host, ListItem, RNHostView, Text } from "@expo/ui";
import { Button as ComposeButton, FilledTonalButton, RadioButton, SegmentedButton, SingleChoiceSegmentedButtonRow } from "@expo/ui/jetpack-compose";
import { fillMaxWidth } from "@expo/ui/jetpack-compose/modifiers";
import { Button as SwiftButton, HStack, Image, Picker, Spacer, Text as SwiftText } from "@expo/ui/swift-ui";
import { buttonBorderShape, buttonStyle, controlSize, font, foregroundStyle, frame, labelStyle, listRowBackground, padding, pickerStyle, scrollContentBackground, tag, tint } from "@expo/ui/swift-ui/modifiers";

import { buttonBehaviorMap, buttonBehaviorMapReversed, DefaultCommandValue, DefaultCommandValueEnglish, MAX_CUSTOM_CMD_DELAY_MS } from "../helper/Constants";
import { useColorTheme } from "../hooks/useColorTheme";
import { toProperCase } from "../helper/Functions";
import { useFocusEffect } from "@react-navigation/native";
interface IComponentModalProps {
  visible: boolean;
  onRequestClose: () => void;
  onSelect: (action: { delay?: number; action?: DefaultCommandValue }) => void;
  initialValue: { delay?: number; action?: DefaultCommandValue } | null;
}

const COMPONENT_CATEGORIES = ["Left", "Right", "Both", "Delay"] as const;

export function ComponentModal({
  onRequestClose,
  onSelect,
  visible,
  initialValue
}: IComponentModalProps) {


  const { colorTheme, themeName } = useColorTheme();

  const [selectedCommand, setSelectedCommand] = useState<typeof DefaultCommandValueEnglish[number] | null>(null);
  const [delay, setDelay] = useState<number>(0);
  const [selectedCategory, setSelectedCategory] = useState<typeof COMPONENT_CATEGORIES[number]>("Left");

  const categories = useMemo(() => ({
    "Left": DefaultCommandValueEnglish.filter(c => c.startsWith("Left")),
    "Right": DefaultCommandValueEnglish.filter(c => c.startsWith("Right")),
    "Both": DefaultCommandValueEnglish.filter(c => c.startsWith("Both")),
  }), [DefaultCommandValueEnglish]);



  // Set starting value on modal open
  useEffect(() => {
    if (!visible) return;

    if (initialValue === null) {
      setSelectedCategory("Left");
      setSelectedCommand(null);
      setDelay(0);
      return;
    }

    setSelectedCommand(!initialValue.action ? null : DefaultCommandValueEnglish[initialValue.action - 1]);
    setDelay(!initialValue.delay ? 0 : Math.min(MAX_CUSTOM_CMD_DELAY_MS, initialValue.delay));

    if (initialValue.delay)
      setSelectedCategory("Delay");
    else if (DefaultCommandValueEnglish[initialValue.action! - 1].startsWith("Left"))
      setSelectedCategory("Left");
    else if (DefaultCommandValueEnglish[initialValue.action! - 1].startsWith("Right"))
      setSelectedCategory("Right");
    else if (DefaultCommandValueEnglish[initialValue.action! - 1].startsWith("Both"))
      setSelectedCategory("Both");

  }, [visible, initialValue]);

  const __onSelect = useCallback(() => {
    onSelect({
      delay: delay > 0 ? delay : undefined,
      action: selectedCommand !== null ? DefaultCommandValueEnglish.findIndex((v => v === selectedCommand)) + 1 : undefined
    });

    setSelectedCommand(null);
    setDelay(0);
  }, [selectedCommand, delay]);


  const __onCancel = () => {
    setSelectedCommand(null);
    setDelay(0);

    onRequestClose();
  }

  const canSubmit = selectedCommand !== null || delay > 0;

  return (
    <Host
      style={{ position: "absolute" }}
      colorScheme={themeName === "crystalWhite" ? "light" : "dark"}
      seedColor={colorTheme.buttonColor}
    >
      <BottomSheet
        isPresented={visible}
        onDismiss={onRequestClose}
        snapPoints={Platform.OS === "ios" ? ["half", "full"] : undefined}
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
                {
                  initialValue !== null ?
                    "Edit Component" :
                    "Add Component"
                }
              </Text>
              : <HStack modifiers={[padding({ horizontal: 20 })]}>
                <SwiftText modifiers={[font({ textStyle: "title2", weight: "bold" }), foregroundStyle(colorTheme.headerTextColor)]}>
                  {
                    initialValue !== null ?
                      "Edit Component" :
                      "Add Component"
                  }
                </SwiftText>
                <Spacer />
                <SwiftButton role="close" label="Close" systemImage="xmark" onPress={() => __onCancel()} modifiers={[labelStyle("iconOnly"), buttonStyle("glass"), buttonBorderShape("circle"), tint(colorTheme.headerTextColor)]} />
              </HStack>
          }

          {/* Sections: "Left", "Right", "Both", "Delay" */}
          {
            Platform.OS === "android" ?
              <Column style={{ paddingHorizontal: 24 }}>
                <SingleChoiceSegmentedButtonRow modifiers={[fillMaxWidth()]}>
                  {
                    COMPONENT_CATEGORIES.map((category) => (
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
                  COMPONENT_CATEGORIES.map((category) => (
                    <SwiftText key={category} modifiers={[tag(category)]}>{category}</SwiftText>
                  ))
                }
              </Picker>
          }

          {
            selectedCategory !== "Delay" ? (
              <FieldGroup
                style={{ backgroundColor: Platform.OS === "android" ? colorTheme.backgroundPrimaryColor : undefined }}
                modifiers={Platform.OS === "ios" ? [scrollContentBackground("hidden"), padding({ bottom: -120 })] : undefined}
              >
                <FieldGroup.Section>
                  {
                    categories[selectedCategory].map((action) => (
                      <ListItem
                        key={action}
                        onPress={() => { setSelectedCommand(action); setDelay(0); }}
                        trailing={
                          Platform.OS === "android" ?
                            <RadioButton
                              selected={action === selectedCommand}
                              onClick={() => { setSelectedCommand(action); setDelay(0); }}
                              colors={{ selectedColor: colorTheme.headerTextColor, unselectedColor: colorTheme.disabledButtonColor }}
                            />
                            : action === selectedCommand ? <Image systemName="checkmark" color={colorTheme.headerTextColor} /> : undefined
                        }
                        modifiers={Platform.OS === "ios" ? [listRowBackground(colorTheme.backgroundSecondaryColor)] : undefined}
                        colors={{ containerColor: colorTheme.backgroundSecondaryColor }}
                      >
                        {action}
                      </ListItem>
                    ))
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
            ) : (
              // Delay entry
              <Column spacing={12} style={{ paddingHorizontal: Platform.OS === "ios" ? 20 : 24 }} modifiers={Platform.OS === "ios" ? [frame({ maxHeight: Infinity, alignment: "top" })] : undefined}>
                <Text
                  textStyle={Platform.OS === "android" ? { fontSize: 16, fontWeight: "500", color: colorTheme.headerTextColor } : undefined}
                  modifiers={Platform.OS === "ios" ? [font({ textStyle: "headline" }), foregroundStyle(colorTheme.headerTextColor)] : undefined}
                >
                  Millisecond Delay
                </Text>

                <RNHostView matchContents={{ vertical: true }}>
                  <View
                    style={{
                      display: "flex",
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "center",
                      columnGap: 20,
                      width: "100%",
                      backgroundColor: colorTheme.backgroundSecondaryColor,
                      borderRadius: 100,
                      paddingHorizontal: 16,
                    }}
                  >
                    <Pressable
                      hitSlop={10}
                      onPress={() => { delay >= 10 ? setDelay((old) => old - 10) : setDelay(0); setSelectedCommand(null); }}
                    >
                      {({ pressed }) => (
                        Platform.OS === "ios" ?
                          <SymbolView name="minus" tintColor={pressed ? colorTheme.buttonColor : colorTheme.headerTextColor} size={20} />
                          : <IonIcons name="remove" color={pressed ? colorTheme.buttonColor : colorTheme.headerTextColor} size={25} />
                      )}
                    </Pressable>

                    <TextInput
                      keyboardType="number-pad"
                      maxLength={5}
                      style={{
                        flex: 1,
                        height: 50,
                        color: colorTheme.textColor,
                        textAlign: "center",
                        fontSize: 18,
                      }}
                      value={delay === 0 ? "" : delay.toString()}
                      textContentType="none"
                      onChangeText={(text) => {
                        if (isNaN(parseInt(text)) && text !== "") return;
                        const parsed = parseInt(text === "" ? "0" : text);
                        setDelay(parsed > MAX_CUSTOM_CMD_DELAY_MS ? MAX_CUSTOM_CMD_DELAY_MS : parsed);
                        setSelectedCommand(null);
                      }}
                      placeholder="Enter Delay"
                      placeholderTextColor={colorTheme.disabledButtonColor}
                    />

                    <Pressable
                      hitSlop={10}
                      onPress={() => { delay <= (MAX_CUSTOM_CMD_DELAY_MS - 10) ? setDelay((old) => old + 10) : setDelay(MAX_CUSTOM_CMD_DELAY_MS); setSelectedCommand(null); }}
                    >
                      {({ pressed }) => (
                        Platform.OS === "ios" ?
                          <SymbolView name="plus" tintColor={pressed ? colorTheme.buttonColor : colorTheme.headerTextColor} size={20} />
                          : <IonIcons name="add" color={pressed ? colorTheme.buttonColor : colorTheme.headerTextColor} size={25} />
                      )}
                    </Pressable>
                  </View>
                </RNHostView>

                <Text
                  textStyle={Platform.OS === "android" ? { fontSize: 14, color: `${colorTheme.textColor}B3` } : undefined}
                  modifiers={Platform.OS === "ios" ? [font({ textStyle: "footnote" }), foregroundStyle({ type: "hierarchical", style: "secondary" })] : undefined}
                >
                  Add a delay, specified in milliseconds, between components of a command sequence to achieve your desired, unique timing and style.
                </Text>
              </Column>
            )
          }

          {
            Platform.OS === "android" ?
              <Column spacing={8} style={{ paddingHorizontal: 24 }}>
                <ComposeButton
                  modifiers={[fillMaxWidth()]}
                  enabled={canSubmit}
                  onClick={__onSelect}
                  colors={{
                    containerColor: colorTheme.buttonColor,
                    contentColor: colorTheme.buttonTextColor,
                    disabledContainerColor: `${colorTheme.textColor}1F`,
                    disabledContentColor: `${colorTheme.textColor}61`,
                  }}
                >
                  <Text>Select Action</Text>
                </ComposeButton>
                <FilledTonalButton
                  modifiers={[fillMaxWidth()]}
                  onClick={() => __onCancel()}
                  colors={{ containerColor: colorTheme.backgroundSecondaryColor, contentColor: colorTheme.headerTextColor }}
                >
                  <Text>Cancel</Text>
                </FilledTonalButton>
              </Column>
              : <Column spacing={8} style={{ paddingHorizontal: 20 }}>
                <Button modifiers={[buttonStyle("glassProminent"), controlSize("large")]} disabled={!canSubmit} onPress={__onSelect}>
                  <Text modifiers={[font({ textStyle: "headline" }), foregroundStyle(canSubmit ? colorTheme.buttonTextColor : { type: "hierarchical", style: "tertiary" }), frame({ maxWidth: Infinity })]}>Select Action</Text>
                </Button>
              </Column>
          }
        </Column>
      </BottomSheet>
    </Host>
  )
}