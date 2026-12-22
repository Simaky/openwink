import { Text, View, Pressable, Platform, ImageSourcePropType } from "react-native";
import DragList, { DragListRenderItemInfo } from "react-native-draglist";
import IonIcons from "@expo/vector-icons/Ionicons";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { SFSymbol, SymbolView } from "expo-symbols";
import { BottomSheet, Column, Host, RNHostView, Row, Spacer, Text as NativeText } from "@expo/ui";
import { Button as SwiftButton, List, Text as SwiftText } from "@expo/ui/swift-ui";
import { buttonBorderShape, buttonStyle, controlSize, environment, font, foregroundStyle, labelStyle, lineLimit, listRowBackground, listStyle, scrollContentBackground, scrollDismissesKeyboard, tint } from "@expo/ui/swift-ui/modifiers";
import { Icon, IconButton } from "@expo/ui/jetpack-compose";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useColorTheme } from "../hooks/useColorTheme";
import { SearchBarFilter } from "./SearchBarFilter";

export type QuickLink = {
  navigation: {
    page: string;
    back: string;
    backHumanReadable: string;
  };
  icon: keyof typeof IonIcons.glyphMap | null;
  title: string;
};

export const PAGE_SYMBOLS: Record<string, SFSymbol> = {
  "radio-outline": "dot.radiowaves.left.and.right",
  "eye-outline": "eye",
  "speedometer-outline": "speedometer",
  "flash-outline": "bolt",
  "bug-outline": "ladybug",
  "information-circle-outline": "info.circle",
  "build-outline": "wrench",
  "color-fill-outline": "paintpalette",
  "settings-outline": "gearshape",
  "document-text-outline": "doc.text",
};

type RouteType = QuickLink & { display: string; visible: boolean; };


const ROUTES: RouteType[] = [
  {
    display: "Module Settings",
    icon: "radio-outline",
    title: "Wave Delay Settings",
    navigation: {
      back: "Home",
      backHumanReadable: "Home",
      page: "WaveDelaySettings",
    },
    visible: false,
  },
  {
    display: "Module Settings",
    icon: "eye-outline",
    title: "Sleepy Eye Settings",
    navigation: {
      back: "Home",
      backHumanReadable: "Home",
      page: "SleepyEyeSettings",
    },
    visible: false,
  },
  {
    display: "Module Settings",
    icon: "speedometer-outline",
    title: "Customize Button Actions",
    navigation: {
      back: "Home",
      backHumanReadable: "Home",
      page: "CustomWinkButton",
    },
    visible: false,
  },
  {
    display: "Module Settings",
    icon: "flash-outline",
    title: "Customize Auxiliary Buttons",
    navigation: {
      back: "Home",
      backHumanReadable: "Home",
      page: "AuxButtons",
    },
    visible: false
  },
  {
    display: "Module Settings",
    icon: "bug-outline",
    title: "Module Debugger",
    navigation: {
      back: "Home",
      backHumanReadable: "Home",
      page: "Debugger",
    },
    visible: false
  },
  {
    display: "Settings",
    icon: "information-circle-outline",
    title: "System Information",
    navigation: {
      back: "Home",
      backHumanReadable: "Home",
      page: "Info",
    },
    visible: false,
  },
  {
    display: "Settings",
    icon: "build-outline",
    title: "Module Settings",
    navigation: {
      back: "Home",
      backHumanReadable: "Home",
      page: "ModuleSettings",
    },
    visible: false,
  },
  {
    display: "Settings",
    icon: "color-fill-outline",
    title: "Change App Theme",
    navigation: {
      back: "Home",
      backHumanReadable: "Home",
      page: "Theme",
    },
    visible: false,
  },
  {
    display: "Settings",
    icon: "settings-outline",
    title: "System Profiles",
    navigation: {
      back: "Home",
      backHumanReadable: "Home",
      page: "SettingsProfiles",
    },
    visible: false,
  }
];
type Action =
  | {
    type: "reorder";
    moveData: { from: number; to: number };
  } | {
    type: "toggle";
    link: RouteType,
    moveData?: undefined;
  };

interface IEditQuickLinksModal {
  visible: boolean;
  close: () => void;
  initialLinks: (QuickLink)[];
  defaultLinks: (QuickLink)[];
  onUpdateLinks: (updatedLinks: (QuickLink)[]) => void;
  resetToDefault: () => void;
}

export function EditQuickLinksModal({
  close,
  defaultLinks,
  initialLinks,
  onUpdateLinks,
  visible,
  resetToDefault,
}: IEditQuickLinksModal) {
  const mappedInitialLinks = useMemo(() => initialLinks.map(l => l.title), [initialLinks]);
  const mappedDefaultLinks = useMemo(() => defaultLinks.map(l => l.title), [defaultLinks]);

  const { colorTheme, themeName } = useColorTheme();

  const [allLinks, setAllLinks] = useState([] as RouteType[]);
  const [filteredLinks, setFilteredLinks] = useState([] as RouteType[]);
  const [androidIcons, setAndroidIcons] = useState([] as ImageSourcePropType[]);

  useEffect(() => {
    if (Platform.OS !== "android") return;
    Promise.all([
      IonIcons.getImageSource("close-outline", 25, colorTheme.headerTextColor),
      IonIcons.getImageSource("eye-outline", 19, colorTheme.textColor),
      IonIcons.getImageSource("eye-off-outline", 19, colorTheme.textColor),
      IonIcons.getImageSource("refresh-outline", 24, colorTheme.textColor),
    ]).then((icons) => setAndroidIcons(icons as ImageSourcePropType[]));
  }, []);

  const onRoutesChange = (
    data: Action,
  ) => {
    if (data.type === "toggle") {
      setAllLinks(prev => {
        const mapped = prev.map(l => l.title === data.link.title ? { ...l, visible: !l.visible } : l);
        return [...mapped.filter(l => l.visible), ...mapped.filter(l => !l.visible)];
      });
      setFilteredLinks(prev => {
        const mapped = prev.map(l => l.title === data.link.title ? { ...l, visible: !l.visible } : l);
        return [...mapped.filter(l => l.visible), ...mapped.filter(l => !l.visible)];
      });
    } else {
      const filteredItemToMove = filteredLinks[data.moveData.from];
      const allLinksIndex = allLinks.findIndex(l => l.title === filteredItemToMove.title);

      setAllLinks((prev) => {
        const spliced = prev.toSpliced(allLinksIndex, 1);
        // 'OK' since filtered links is either the same or smaller than allLinks
        spliced.splice(data.moveData.to, 0, filteredItemToMove);

        return [...spliced.filter(l => l.visible), ...spliced.filter(l => !l.visible)];
      });

      setFilteredLinks((prev) => {
        const spliced = prev.toSpliced(data.moveData.from, 1);
        spliced.splice(data.moveData.to, 0, filteredItemToMove);

        return [...spliced.filter(l => l.visible), ...spliced.filter(l => !l.visible)];
      });

    }
  }

  const setLinkValues = (visibleTitles: string[]) => {
    const mappedLinks = ROUTES.map(r => visibleTitles.includes(r.title) ? { ...r, visible: true } : r);
    const visible = mappedLinks.filter(r => r.visible);
    const hidden = mappedLinks.filter(r => !r.visible);

    setAllLinks([...visible, ...hidden]);
    setFilteredLinks([...visible, ...hidden]);
  }

  useEffect(() => setLinkValues(mappedInitialLinks), [mappedInitialLinks]);

  const resetToStart = () => setLinkValues(mappedDefaultLinks);
  const __saveLinksOnClose = () => {
    onUpdateLinks(allLinks.filter(l => l.visible).map(l => ({ icon: l.icon, navigation: l.navigation, title: l.title })));
    close();
  };

  const renderDragItem = useCallback(
    ({
      isActive,
      item,
      index,
      onDragEnd,
      onDragStart,
    }: DragListRenderItemInfo<RouteType>) => {


      return (
        <View style={{
          width: "100%",
          padding: 13,
          paddingHorizontal: 13,
          borderRadius: 10,
          marginBottom: 12,
          backgroundColor: colorTheme.backgroundPrimaryColor,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}>
          <View style={{
            flex: 1,
            marginRight: 8,
            flexDirection: "row",
            alignItems: "center",
            columnGap: 10,
          }}>
            <Pressable
              onPressIn={onDragStart}
              onPressOut={onDragEnd}
              hitSlop={10}
            >
              {
                ({ pressed }) => (
                  <MaterialIcons name="drag-indicator" size={22} color={pressed ? colorTheme.buttonColor : colorTheme.headerTextColor} />
                )
              }
            </Pressable>

            <View style={{ flexDirection: "row", alignItems: "center", columnGap: 7, flexShrink: 1 }}>
              <View
                style={{
                  height: 30,
                  width: 30,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: `${colorTheme.disabledButtonColor}4D`,
                  borderRadius: 7,
                }}
              >
                <IonIcons
                  name={item.icon!}
                  size={19}
                  color={colorTheme.textColor}
                />
              </View>
              <View style={{
                alignItems: "flex-start",
                flexShrink: 1,
              }}>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                  style={{
                    color: colorTheme.textColor,
                    fontFamily: "IBMPlexSans_500Medium"
                  }}
                >
                  {item.title}
                </Text>
                <Text style={{
                  color: item.visible ? colorTheme.disabledButtonColor : `${colorTheme.disabledButtonColor}80`,
                  fontFamily: "IBMPlexSans_400Regular"
                }}>
                  {item.visible ? "Visible on home page" : "Hidden from home page"}
                </Text>
              </View>

            </View>
          </View>

          <Host
            matchContents
            colorScheme={themeName === "crystalWhite" ? "light" : "dark"}
            seedColor={colorTheme.buttonColor}
          >
            {
              Platform.OS === "ios" ? (
                <SwiftButton
                  label={item.visible ? "Hide" : "Show"}
                  systemImage={item.visible ? "eye" : "eye.slash"}
                  onPress={() => onRoutesChange({ type: "toggle", link: item })}
                  modifiers={[labelStyle("iconOnly"), buttonStyle("borderless"), tint(colorTheme.textColor)]}
                />
              ) : (
                androidIcons.length > 2 ?
                  <IconButton onClick={() => onRoutesChange({ type: "toggle", link: item })}>
                    <Icon source={item.visible ? androidIcons[1] : androidIcons[2]} tint={colorTheme.textColor} size={19} />
                  </IconButton>
                  : <></>
              )
            }
          </Host>
        </View>
      )

    }, [androidIcons, colorTheme]);

  return (
    <Host
      style={{ position: "absolute" }}
      colorScheme={themeName === "crystalWhite" ? "light" : "dark"}
      seedColor={colorTheme.buttonColor}
    >
      <BottomSheet
        isPresented={visible}
        onDismiss={() => visible && __saveLinksOnClose()}
        containerColor={Platform.OS === "android" ? colorTheme.backgroundSecondaryColor : colorTheme.backgroundPrimaryColor}
        contentPadding={0}
        snapPoints={Platform.OS === "ios" ? ["half", "full"] : undefined}
      >
        <Column
          spacing={Platform.OS === "ios" ? 12 : 16}
          style={{ paddingTop: Platform.OS === "ios" ? 20 : 0, paddingBottom: Platform.OS === "ios" ? 20 : 24, paddingHorizontal: Platform.OS === "ios" ? 0 : 24 }}
        >
          {
            Platform.OS === "android" ?
              <Row alignment="center">
                <NativeText textStyle={{ fontSize: 22, fontWeight: "400", color: colorTheme.headerTextColor }}>
                  Edit Quick Links
                </NativeText>
                <Spacer flexible />
                {
                  androidIcons.length > 0 &&
                  <IconButton onClick={__saveLinksOnClose}>
                    <Icon source={androidIcons[0]} tint={colorTheme.headerTextColor} size={25} />
                  </IconButton>
                }
              </Row>
              : <Row alignment="center" style={{ paddingHorizontal: 20 }}>
                <SwiftText modifiers={[font({ textStyle: "title2", weight: "bold" }), foregroundStyle(colorTheme.headerTextColor)]}>
                  Edit Quick Links
                </SwiftText>
                <Spacer flexible />
                <SwiftButton role="close" label="Close" systemImage="xmark" onPress={__saveLinksOnClose} modifiers={[labelStyle("iconOnly"), buttonStyle("glass"), buttonBorderShape("circle"), tint(colorTheme.headerTextColor)]} />
              </Row>
          }

          <RNHostView matchContents={{ vertical: true }}>
            <View style={{ width: "100%", rowGap: 15, paddingHorizontal: Platform.OS === "ios" ? 20 : 0 }}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  columnGap: 10,
                  width: "100%",
                }}
              >
                <Host
                  matchContents
                  colorScheme={themeName === "crystalWhite" ? "light" : "dark"}
                  seedColor={colorTheme.buttonColor}
                >
                  {
                    Platform.OS === "ios" ? (
                      <SwiftButton
                        label="Reset"
                        systemImage="arrow.counterclockwise"
                        onPress={resetToDefault}
                        modifiers={[labelStyle("iconOnly"), buttonStyle("glass"), buttonBorderShape("circle"), controlSize("large"), tint(colorTheme.textColor)]}
                      />
                    ) : (
                      androidIcons.length > 3 ?
                        <IconButton onClick={resetToDefault}>
                          <Icon source={androidIcons[3]} tint={colorTheme.textColor} size={24} />
                        </IconButton>
                        : <></>
                    )
                  }
                </Host>
                <SearchBarFilter
                  useFilters={false}
                  filterables={allLinks}
                  searchFilterKey="title"
                  onFilterTextChange={() => { }}
                  placeholderText="Filter by page name..."
                  onFilteredItemsUpdate={(filteredRoutes) => {
                    setFilteredLinks(filteredRoutes);
                  }}
                  backgroundColor={Platform.OS === "android" ? colorTheme.backgroundPrimaryColor : colorTheme.backgroundSecondaryColor}
                />
              </View>

              {
                Platform.OS === "android" &&
                <View
                  style={{
                    width: "100%",
                    height: 320
                  }}
                >
                  <DragList
                    data={filteredLinks}
                    keyExtractor={(item) => `${item.title}-draggable`}
                    renderItem={renderDragItem}
                    scrollEnabled
                    contentContainerStyle={{ alignItems: "center" }}
                    onReordered={(from, to) => {
                      onRoutesChange({ type: "reorder", moveData: { from, to } });
                    }}
                  />
                </View>
              }
            </View>
          </RNHostView>

          {
            Platform.OS === "ios" &&
            <List modifiers={[listStyle("insetGrouped"), scrollContentBackground("hidden"), scrollDismissesKeyboard("interactively"), environment("editMode", "active")]}>
              <List.ForEach
                data={filteredLinks}
                keyExtractor={(item) => `${item.title}-draggable`}
                recycling={false}
                onMove={(sourceIndices, destination) => {
                  // swiftui counts the destination before the row is removed
                  onRoutesChange({ type: "reorder", moveData: { from: sourceIndices[0], to: destination > sourceIndices[0] ? destination - 1 : destination } });
                }}
              >
                {({ item }) => (
                  <Row alignment="center" spacing={10} modifiers={[listRowBackground(colorTheme.backgroundSecondaryColor)]}>
                    <RNHostView matchContents>
                      <View
                        style={{
                          height: 30,
                          width: 30,
                          alignItems: "center",
                          justifyContent: "center",
                          backgroundColor: `${colorTheme.disabledButtonColor}4D`,
                          borderRadius: 7,
                        }}
                      >
                        <SymbolView
                          name={PAGE_SYMBOLS[item.icon!]}
                          size={19}
                          tintColor={colorTheme.textColor}
                        />
                      </View>
                    </RNHostView>
                    <Column spacing={2}>
                      <SwiftText modifiers={[lineLimit(1), foregroundStyle(colorTheme.textColor)]}>
                        {item.title}
                      </SwiftText>
                      <SwiftText modifiers={[font({ textStyle: "footnote" }), foregroundStyle(`${colorTheme.textColor}${item.visible ? "99" : "66"}`)]}>
                        {item.visible ? "Visible on home page" : "Hidden from home page"}
                      </SwiftText>
                    </Column>
                    <Spacer flexible />
                    <SwiftButton
                      label={item.visible ? "Hide" : "Show"}
                      systemImage={item.visible ? "eye" : "eye.slash"}
                      onPress={() => onRoutesChange({ type: "toggle", link: item })}
                      modifiers={[labelStyle("iconOnly"), buttonStyle("borderless"), tint(colorTheme.textColor)]}
                    />
                  </Row>
                )}
              </List.ForEach>
            </List>
          }

          <Row alignment="center" style={{ paddingHorizontal: Platform.OS === "ios" ? 20 : 0 }}>
            <NativeText
              textStyle={Platform.OS === "android" ? { fontSize: 14, color: `${colorTheme.textColor}B3` } : undefined}
              modifiers={Platform.OS === "ios" ? [font({ textStyle: "footnote" }), foregroundStyle({ type: "hierarchical", style: "secondary" })] : undefined}
            >
              Changes are saved automatically
            </NativeText>
            <Spacer flexible />
            <NativeText
              textStyle={Platform.OS === "android" ? { fontSize: 14, color: `${colorTheme.textColor}B3` } : undefined}
              modifiers={Platform.OS === "ios" ? [font({ textStyle: "footnote" }), foregroundStyle({ type: "hierarchical", style: "secondary" })] : undefined}
            >
              {`${allLinks.filter(r => r.visible).length} of ${ROUTES.length} visible`}
            </NativeText>
          </Row>
        </Column>
      </BottomSheet>
    </Host>
  );
}
