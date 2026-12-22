import React, { useEffect, useState } from "react";
import { ImageSourcePropType, Platform, View } from "react-native";
import IonIcons from "@expo/vector-icons/Ionicons";
import { RNHostView, Text } from "@expo/ui";
import { DisclosureGroup, VStack } from "@expo/ui/swift-ui";
import { listRowBackground, listRowInsets } from "@expo/ui/swift-ui/modifiers";
import { AnimatedVisibility, Column, EnterTransition, ExitTransition, Icon, ListItem } from "@expo/ui/jetpack-compose";
import { animated, clickable, fillMaxWidth, graphicsLayer, padding, spring } from "@expo/ui/jetpack-compose/modifiers";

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
  const [chevron, setChevron] = useState(null as ImageSourcePropType | null);
  const { colorTheme } = useColorTheme();

  useEffect(() => {
    if (Platform.OS !== "android") return;
    IonIcons.getImageSource("chevron-down-outline", 20, colorTheme.headerTextColor).then((icon) => setChevron(icon as ImageSourcePropType));
  }, []);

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

  // swiftui has a native disclosure row, compose gets a list item header that fills the row
  return Platform.OS === "ios" ? (
    <DisclosureGroup
      isExpanded={open}
      onIsExpandedChange={setOpen}
      modifiers={[listRowBackground(colorTheme.backgroundSecondaryColor)]}
    >
      <DisclosureGroup.Label>
        <Text>{headerText}</Text>
      </DisclosureGroup.Label>
      {/* always mounted so swiftui already knows the height when it animates open */}
      <VStack modifiers={[listRowInsets({ top: 12, leading: 0, bottom: 12, trailing: 20 })]}>
        {content}
      </VStack>
    </DisclosureGroup>
  ) : (
    <Column modifiers={[fillMaxWidth()]}>
      <ListItem
        colors={{ containerColor: "transparent" }}
        modifiers={[clickable(() => setOpen((open) => !open))]}
      >
        <ListItem.HeadlineContent>
          <Text>{headerText}</Text>
        </ListItem.HeadlineContent>
        <ListItem.TrailingContent>
          {
            chevron &&
            <Icon source={chevron} tint={colorTheme.headerTextColor} size={20} modifiers={[graphicsLayer({ rotationZ: animated(open ? 180 : 0, spring()) })]} />
          }
        </ListItem.TrailingContent>
      </ListItem>
      <AnimatedVisibility
        visible={open}
        enterTransition={EnterTransition.expandVertically().plus(EnterTransition.fadeIn())}
        exitTransition={ExitTransition.shrinkVertically().plus(ExitTransition.fadeOut())}
      >
        <Column modifiers={[fillMaxWidth(), padding(16, 0, 16, 8)]}>
          {content}
        </Column>
      </AnimatedVisibility>
    </Column>
  )

}