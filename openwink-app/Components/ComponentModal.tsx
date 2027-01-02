import { useCallback, useEffect, useMemo, useState } from "react";
import { Platform, Pressable, TextInput, View } from "react-native";
import IonIcons from "@expo/vector-icons/Ionicons";
import { SymbolView } from "expo-symbols";
import { Column, FieldGroup, ListItem, RNHostView, Text } from "@expo/ui";
import { RadioButton } from "@expo/ui/jetpack-compose";
import { Image, Spacer } from "@expo/ui/swift-ui";
import { font, foregroundStyle, frame, listRowBackground, padding, scrollContentBackground } from "@expo/ui/swift-ui/modifiers";

import { buttonBehaviorMap, buttonBehaviorMapReversed, DefaultCommandValue, DefaultCommandValueEnglish, MAX_CUSTOM_CMD_DELAY_MS } from "../helper/Constants";
import { useColorTheme } from "../hooks/useColorTheme";
import { toProperCase } from "../helper/Functions";
import { SegmentedControl } from "./SegmentedControl";
import { SheetModal } from "./SheetModal";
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


  const { colorTheme } = useColorTheme();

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
    <SheetModal
      visible={visible}
      title={initialValue !== null ? "Edit Component" : "Add Component"}
      close={__onCancel}
      submitText="Select Action"
      submit={__onSelect}
      disabled={!canSubmit}
      snapPoints={Platform.OS === "ios" ? ["half", "full"] : undefined}
    >
      {/* Sections: "Left", "Right", "Both", "Delay" */}
      <Column style={{ paddingHorizontal: 20 }}>
        <SegmentedControl options={COMPONENT_CATEGORIES} selected={selectedCategory} onSelect={setSelectedCategory} />
      </Column>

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
          <Column spacing={12} style={{ paddingHorizontal: 20 }} modifiers={Platform.OS === "ios" ? [frame({ maxHeight: Infinity, alignment: "top" })] : undefined}>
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
    </SheetModal>
  )
}