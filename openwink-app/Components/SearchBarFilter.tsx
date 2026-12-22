import { useEffect, useRef, useState } from "react";
import { ImageSourcePropType, Platform } from "react-native";
import IonIcons from "@expo/vector-icons/Ionicons";
import { BottomSheet, Checkbox, Column, FieldGroup, Host, ListItem, Switch, Text } from "@expo/ui";
import { Button as SwiftButton, HStack, Image, Spacer, Text as SwiftText, TextField, TextFieldRef } from "@expo/ui/swift-ui";
import { buttonBorderShape, buttonStyle, controlSize, font, foregroundStyle, glassEffect, labelStyle, listRowBackground, padding, scrollContentBackground, submitLabel, tint } from "@expo/ui/swift-ui/modifiers";
import { DockedSearchBar, Icon, IconButton, Text as ComposeText } from "@expo/ui/jetpack-compose";
import { fillMaxWidth } from "@expo/ui/jetpack-compose/modifiers";

import { useColorTheme } from "../hooks/useColorTheme";

interface BaseSearchBarFilter<
  T extends ReadonlyArray<string>,
  K extends Array<{ [key: string]: any }>,
  I extends keyof (K[number]) & string,
> {
  searchFilterKey: I;
  onFilterTextChange: (filterText: string) => void;
  onFilteredItemsUpdate: (filteredItems: K) => void;
  filterables: K;
  placeholderText: string;
  backgroundColor?: string;
}

interface SearchBarFilterWithFilters<
  T extends ReadonlyArray<string>,
  K extends Array<{ [key: string]: any }>,
  I extends keyof (K[number]) & string,
> extends BaseSearchBarFilter<T, K, I> {
  useFilters: true;
  filters: T;
  onFiltersChange: (selectedFilters: T[number][]) => void;
  filterTitleText: string;
  filterFn: (filterData: {
    itemsToFilter: K;
    filterType: "narrow" | "inclusive";
    selectedFilters: T[number][];
  }) => K;
}

interface SearchBarFilterWithoutFilters<
  T extends ReadonlyArray<string>,
  K extends Array<{ [key: string]: any }>,
  I extends keyof (K[number]) & string,
> extends BaseSearchBarFilter<T, K, I> {
  useFilters: false;
  filters?: never;
  onFiltersChange?: never;
  filterFn?: never;
  filterTitleText?: never;
}

type ISearchBarFilter<
  T extends ReadonlyArray<string>,
  K extends Array<{ [key: string]: any }>,
  I extends keyof (K[number]) & string,
> =
  | SearchBarFilterWithFilters<T, K, I>
  | SearchBarFilterWithoutFilters<T, K, I>;

export function SearchBarFilter<
  T extends ReadonlyArray<string>,
  K extends Array<{ [key: string]: any }>,
  I extends keyof (K[number]) & string,
  J extends boolean,
>({
  searchFilterKey,
  useFilters,
  filterables,
  filters,
  filterTitleText,
  onFilterTextChange,
  onFiltersChange,
  onFilteredItemsUpdate,
  filterFn,
  placeholderText,
  backgroundColor
}: ISearchBarFilter<T, K, I>) {

  const { colorTheme, themeName } = useColorTheme();


  const [filtersOpen, setFiltersOpen] = useState(false);

  const [__filters, __setFilters] = useState([] as (T[number])[]);
  const [__fitlerText, __setFilterText] = useState("");
  const [filterType, setFilterType] = useState("narrow" as "narrow" | "inclusive");
  const searchRef = useRef<TextFieldRef>(null);
  const [androidIcons, setAndroidIcons] = useState([] as ImageSourcePropType[]);

  useEffect(() => {
    if (Platform.OS !== "android") return;
    Promise.all([
      IonIcons.getImageSource("search", 24, colorTheme.textColor),
      IonIcons.getImageSource("options-outline", 24, colorTheme.headerTextColor),
    ]).then((icons) => setAndroidIcons(icons as ImageSourcePropType[]));
  }, []);

  const createFilteredItems = () => {
    const fitleredByName: K = [] as any;
    if (__filters.length < 1 && __fitlerText.length < 1) return filterables;
    // Text filter
    for (const item of filterables) {
      if ((item[searchFilterKey].toLowerCase().includes(__fitlerText.toLowerCase()))) {
        fitleredByName.push(item);
        continue;
      }
    }
    // Implementation based filter
    if (useFilters) {
      const filtered = filterFn({ filterType, itemsToFilter: fitleredByName, selectedFilters: __filters });
      return filtered;
    } else return fitleredByName;
  }

  const __onFilterTextChange = (text: string) => __setFilterText(text);


  const __onFiltersChange = (filter: T[number]) => {
    __setFilters((prev) => {
      if (prev.includes(filter)) {
        const index = prev.indexOf(filter);
        const arr = prev.toSpliced(index, 1);
        return arr;
      } else return [...prev, filter]
    });
  }

  const __onFilteredItemsUpdate = (filteredItems: K) => onFilteredItemsUpdate(filteredItems);


  useEffect(() => {
    if (useFilters) {
      onFiltersChange(__filters);
      __onFilteredItemsUpdate(createFilteredItems());
    }
  }, [__filters]);
  useEffect(() => {
    onFilterTextChange(__fitlerText);
    __onFilteredItemsUpdate(createFilteredItems());
  }, [__fitlerText]);
  useEffect(() => {
    __onFilteredItemsUpdate(createFilteredItems());
  }, [filterType]);


  const rowColors = { containerColor: colorTheme.backgroundSecondaryColor };
  const rowBackground = Platform.OS === "ios" ? [listRowBackground(colorTheme.backgroundSecondaryColor)] : undefined;

  return (
    <>
      <Host
        matchContents={{ vertical: true }}
        style={Platform.OS === "ios" ? { flex: 1 } : { width: "80%", flexShrink: 1 }}
        colorScheme={themeName === "crystalWhite" ? "light" : "dark"}
        seedColor={colorTheme.buttonColor}
      >
        {
          Platform.OS === "ios" ? (
            <HStack
              spacing={8}
              modifiers={[padding({ horizontal: 14, vertical: 10 }), glassEffect({ glass: { variant: "regular", interactive: true, tint: backgroundColor }, shape: "capsule" })]}
            >
              <Image systemName="magnifyingglass" modifiers={[foregroundStyle({ type: "hierarchical", style: "secondary" })]} />
              <TextField ref={searchRef} placeholder={placeholderText} onTextChange={__onFilterTextChange} modifiers={[submitLabel("search")]} />
              {
                __fitlerText.length > 0 &&
                <SwiftButton
                  label="Clear"
                  systemImage="xmark.circle.fill"
                  onPress={() => { searchRef.current?.clear(); __onFilterTextChange(""); }}
                  modifiers={[labelStyle("iconOnly"), buttonStyle("plain"), foregroundStyle({ type: "hierarchical", style: "secondary" })]}
                />
              }
            </HStack>
          ) : (
            <DockedSearchBar key={androidIcons.length} onQueryChange={__onFilterTextChange} modifiers={[fillMaxWidth()]}>
              <DockedSearchBar.Placeholder>
                <ComposeText>{placeholderText}</ComposeText>
              </DockedSearchBar.Placeholder>
              {
                androidIcons.length > 0 &&
                <DockedSearchBar.LeadingIcon>
                  <Icon source={androidIcons[0]} size={24} />
                </DockedSearchBar.LeadingIcon>
              }
            </DockedSearchBar>
          )
        }
      </Host>
      {
        useFilters ?
          <Host
            matchContents
            colorScheme={themeName === "crystalWhite" ? "light" : "dark"}
            seedColor={colorTheme.buttonColor}
          >
            {
              Platform.OS === "ios" ? (
                <SwiftButton
                  label={filterTitleText}
                  systemImage="line.3.horizontal.decrease"
                  onPress={() => setFiltersOpen(true)}
                  modifiers={[labelStyle("iconOnly"), buttonStyle("glass"), buttonBorderShape("circle"), controlSize("large"), tint(colorTheme.headerTextColor)]}
                />
              ) : (
                androidIcons.length > 1 ?
                  <IconButton onClick={() => setFiltersOpen(true)}>
                    <Icon source={androidIcons[1]} tint={colorTheme.headerTextColor} size={24} />
                  </IconButton>
                  : <></>
              )
            }
          </Host>
          : <></>
      }

      {
        useFilters ?
          <Host
            style={{ position: "absolute" }}
            colorScheme={themeName === "crystalWhite" ? "light" : "dark"}
            seedColor={colorTheme.buttonColor}
          >
            <BottomSheet
              isPresented={filtersOpen}
              onDismiss={() => setFiltersOpen(false)}
              snapPoints={["half", "full"]}
              containerColor={colorTheme.backgroundPrimaryColor}
              contentPadding={0}
            >
              <Column spacing={Platform.OS === "ios" ? 12 : 16} style={{ paddingTop: Platform.OS === "ios" ? 20 : 0 }}>
                {
                  Platform.OS === "android" ?
                    <Text
                      style={{ paddingHorizontal: 24 }}
                      textStyle={{ fontSize: 22, fontWeight: "400", color: colorTheme.headerTextColor }}
                    >
                      {filterTitleText}
                    </Text>
                    : <HStack modifiers={[padding({ horizontal: 20 })]}>
                      <SwiftText modifiers={[font({ textStyle: "title2", weight: "bold" }), foregroundStyle(colorTheme.headerTextColor)]}>
                        {filterTitleText}
                      </SwiftText>
                      <Spacer />
                      <SwiftButton role="close" label="Close" systemImage="xmark" onPress={() => setFiltersOpen(false)} modifiers={[labelStyle("iconOnly"), buttonStyle("glass"), buttonBorderShape("circle"), tint(colorTheme.headerTextColor)]} />
                    </HStack>
                }

                <FieldGroup
                  style={{ backgroundColor: Platform.OS === "android" ? colorTheme.backgroundPrimaryColor : undefined }}
                  modifiers={Platform.OS === "ios" ? [scrollContentBackground("hidden")] : undefined}
                >
                  <FieldGroup.Section>
                    <ListItem
                      trailing={<Switch value={filterType === "narrow"} onValueChange={(isOn) => setFilterType(isOn ? "narrow" : "inclusive")} />}
                      modifiers={rowBackground}
                      colors={rowColors}
                    >
                      Filters Narrow
                    </ListItem>
                    <ListItem
                      onPress={() => __setFilters([] as T[number][])}
                      modifiers={rowBackground}
                      colors={rowColors}
                    >
                      Clear Filters
                    </ListItem>
                  </FieldGroup.Section>

                  <FieldGroup.Section>
                    {
                      filters.map(filter => (
                        <ListItem
                          key={filter}
                          onPress={() => __onFiltersChange(filter)}
                          trailing={Platform.OS === "android" ? <Checkbox value={__filters.includes(filter)} onValueChange={() => __onFiltersChange(filter)} /> : __filters.includes(filter) ? <Image systemName="checkmark" color={colorTheme.headerTextColor} /> : undefined}
                          modifiers={rowBackground}
                          colors={rowColors}
                        >
                          {filter}
                        </ListItem>
                      ))
                    }
                  </FieldGroup.Section>
                </FieldGroup>
              </Column>
            </BottomSheet>
          </Host>
          : <></>
      }
    </>
  )
}
