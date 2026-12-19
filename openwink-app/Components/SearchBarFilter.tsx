import { useEffect, useState } from "react";
import { Platform, Pressable, View } from "react-native";
import { TextInput } from "react-native-gesture-handler";
import IonIcons from "@expo/vector-icons/Ionicons";
import Octicons from "@react-native-vector-icons/octicons";
import { BottomSheet, Checkbox, Column, FieldGroup, Host, ListItem, Switch, Text } from "@expo/ui";
import { Button as SwiftButton, HStack, Spacer, Text as SwiftText } from "@expo/ui/swift-ui";
import { buttonBorderShape, buttonStyle, font, foregroundStyle, listRowBackground, padding, scrollContentBackground } from "@expo/ui/swift-ui/modifiers";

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
      <View style={{ position: "relative", width: "80%" }}>
        <TextInput
          style={{
            height: 40,
            backgroundColor: backgroundColor ? backgroundColor : colorTheme.backgroundSecondaryColor,
            paddingHorizontal: 40,
            paddingRight: 10,
            borderRadius: 100,
            fontFamily: "IBMPlexSans_400Regular",
            color: colorTheme.textColor,
          }}
          onChangeText={__onFilterTextChange}
          placeholderTextColor={colorTheme.disabledButtonColor}
          placeholder={placeholderText}
        />
        <IonIcons name="search" size={20} color={colorTheme.textColor} style={{ position: "absolute", left: 12, top: 10, }} />
      </View>
      {
        useFilters ?
          <Pressable
            hitSlop={10}
            onPress={() => setFiltersOpen(true)}
          >
            {
              ({ pressed }) =>
                <Octicons name="sliders" size={23} color={pressed ? colorTheme.buttonColor : colorTheme.textColor} />
            }
          </Pressable>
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
              containerColor={Platform.OS === "android" ? colorTheme.backgroundPrimaryColor : undefined}
              contentPadding={0}
            >
              <Column spacing={Platform.OS === "ios" ? 20 : 16} style={{ paddingTop: Platform.OS === "ios" ? 20 : 0 }}>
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
                      <SwiftButton role="close" onPress={() => setFiltersOpen(false)} modifiers={[buttonStyle("glass"), buttonBorderShape("circle")]} />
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
                          trailing={<Checkbox value={__filters.includes(filter)} onValueChange={() => __onFiltersChange(filter)} />}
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
