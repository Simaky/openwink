import React, { useState } from "react";
import { Platform, View } from "react-native";
import IonIcons from "@expo/vector-icons/Ionicons";
import { Column, RNHostView, Row, Text } from "@expo/ui";
import { DisclosureGroup } from "@expo/ui/swift-ui";
import { listRowBackground, tint } from "@expo/ui/swift-ui/modifiers";
import { clickable, defaultMinSize, fillMaxWidth, weight } from "@expo/ui/jetpack-compose/modifiers";

import { useColorTheme } from "../hooks/useColorTheme";

interface IAccordionDropdownProps {
  headerText: string;
  dropdown: React.JSX.Element;
}

export function AccordionDropdown({
  headerText,
  dropdown,
}: IAccordionDropdownProps) {

  const [open, setOpen] = useState(false);
  const { colorTheme } = useColorTheme();

  const content = (
    <RNHostView matchContents={{ vertical: true }}>
      <View
        style={{
          width: "100%",
          paddingVertical: 8,
          rowGap: 15,
          alignItems: "center",
        }}
      >
        {dropdown}
      </View>
    </RNHostView>
  );

  // swiftui has a native disclosure row, compose gets a header row inside the list item
  return Platform.OS === "ios" ? (
    <DisclosureGroup
      isExpanded={open}
      onIsExpandedChange={setOpen}
      // the chevron takes the tint, which is too dark to read in most themes
      modifiers={[listRowBackground(colorTheme.backgroundSecondaryColor), tint(colorTheme.headerTextColor)]}
    >
      <DisclosureGroup.Label>
        <Text>{headerText}</Text>
      </DisclosureGroup.Label>
      {/* always mounted so swiftui already knows the height when it animates open */}
      {content}
    </DisclosureGroup>
  ) : (
    <Column>
      <Row alignment="center" modifiers={[fillMaxWidth(), defaultMinSize({ minHeight: 40 }), clickable(() => setOpen((open) => !open))]}>
        <Text modifiers={[weight(1)]}>{headerText}</Text>
        <RNHostView matchContents>
          <IonIcons name={open ? "chevron-up-outline" : "chevron-down-outline"} size={20} color={colorTheme.headerTextColor} />
        </RNHostView>
      </Row>
      {open ? content : <></>}
    </Column>
  )

}