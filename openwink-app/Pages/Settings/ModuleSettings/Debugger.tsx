import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Platform, ScrollView, ScrollViewInstance, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";
import { Checkbox, Column, FieldGroup, Host, ListItem, RNHostView, Switch, Text as NativeText } from "@expo/ui";
import { disabled, listRowBackground, pickerStyle, tag } from "@expo/ui/swift-ui/modifiers";
import { fillMaxWidth } from "@expo/ui/jetpack-compose/modifiers";
import { FilterChip, FlowRow } from "@expo/ui/jetpack-compose";
import { Picker } from "@expo/ui/swift-ui";
import { File, Paths } from "expo-file-system";
import * as FileSharing from "expo-sharing";

import { SearchBarFilter, SettingsToolbar, TooltipHeader } from "../../../Components";
import { DebugLevel, DebugLevelLabels } from "../../../helper/Constants";
import { DebugLogEntry } from "../../../helper/Types";
import { useColorTheme } from "../../../hooks/useColorTheme";
import { useBleConnection } from "../../../Providers/BleConnectionProvider";
import { useBleMonitor } from "../../../Providers/BleMonitorProvider";
import { useBleCommand } from "../../../Providers/BleCommandProvider";

const LEVEL_OPTIONS: Array<{
  level: DebugLevel;
  name: string;
}> = [
    { level: DebugLevel.ERROR, name: "Error" },
    { level: DebugLevel.WARN, name: "Warn" },
    { level: DebugLevel.INFO, name: "Info" },
    { level: DebugLevel.DEBUG, name: "Debug" },
    { level: DebugLevel.VERBOSE, name: "Verbose" },
  ];

const FILTER_LEVELS = ["Error", "Warn", "Info", "Debug", "Verbose"] as const;
const EMPTY_FILTERABLES: DebugLogEntry[] = [];

const getLevelColor = (
  levelChar: DebugLogEntry["levelChar"],
  disabledColor: string,
  defaultColor: string,
) => {
  switch (levelChar) {
    case "E": return "#ff6b6b";
    case "W": return "#FFBF00E0";
    case "I": return "#43A5BE";
    case "D": return "#4caf50";
    case "V": return disabledColor;
    default: return defaultColor;
  }
};

const DebugLogRow = memo(function DebugLogRow({
  entry,
  textColor,
  disabledButtonColor,
}: {
  entry: DebugLogEntry;
  textColor: string;
  disabledButtonColor: string;
}) {
  return (
    <Text
      style={{
        color: textColor,
        fontFamily: Platform.OS === "ios" ? "System" : "IBMPlexSans_400Regular",
        fontSize: 13,
        width: "100%",
      }}
    >
      <Text
        style={{
          color: `${disabledButtonColor}B0`,
          fontFamily: Platform.OS === "ios" ? "System" : "IBMPlexSans_400Regular",
        }}
      >
        {entry.timestamp}{"  "}
      </Text>
      <Text
        style={{
          color: getLevelColor(entry.levelChar, disabledButtonColor, textColor),
          fontFamily: Platform.OS === "ios" ? "System" : "IBMPlexSans_700Bold",
          fontWeight: Platform.OS === "ios" ? "700" : undefined,
        }}
      >
        [{entry.levelChar}][{entry.tag}]{"   "}
      </Text>
      {entry.message}
    </Text>
  );
});

export function Debugger() {

  const { colorTheme, theme, themeName } = useColorTheme();
  const insets = useSafeAreaInsets();

  const { isConnected } = useBleConnection();
  const { debugLevel, debugLogs, clearDebugLogs } = useBleMonitor();
  const { setModuleDebugLevel } = useBleCommand();

  const [selectedLevel, setSelectedLevel] = useState<DebugLevel>(
    debugLevel !== DebugLevel.NONE ? debugLevel : DebugLevel.DEBUG,
  );
  const [autoScroll, setAutoScroll] = useState(true);
  const [filterText, setFilterText] = useState("");
  const [selectedFilters, setSelectedFilters] = useState<(typeof FILTER_LEVELS)[number][]>([]);

  const scrollViewRef = useRef<ScrollViewInstance>(null);
  const hasInitialScrolledRef = useRef(false);

  const debugActive = debugLevel !== DebugLevel.NONE;

  useEffect(() => {
    if (debugLevel !== DebugLevel.NONE) {
      setSelectedLevel(debugLevel);
    }
  }, [debugLevel]);

  const toggleDebugSession = useCallback(async (isOn: boolean) => {
    if (!isConnected) return;
    if (isOn) {
      await setModuleDebugLevel(selectedLevel);
    } else {
      await setModuleDebugLevel(DebugLevel.NONE);
    }
  }, [isConnected, selectedLevel, setModuleDebugLevel]);

  const handleSelectLevel = useCallback(async (level: DebugLevel) => {
    setSelectedLevel(level);
    if (isConnected && debugActive) {
      await setModuleDebugLevel(level);
    }
  }, [isConnected, debugActive, setModuleDebugLevel]);

  const filteredLogs = useMemo(() => {
    const query = filterText.trim().toLowerCase();
    return debugLogs.filter((entry) => {
      if (selectedFilters.length > 0) {
        const levelLabel = DebugLevelLabels[entry.level] as (typeof FILTER_LEVELS)[number];
        if (!selectedFilters.includes(levelLabel)) return false;
      }

      if (query.length > 0) {
        const matchesMessage = entry.message.toLowerCase().includes(query);
        const matchesTag = entry.tag.toLowerCase().includes(query);
        const matchesRaw = entry.raw.toLowerCase().includes(query);
        if (!matchesMessage && !matchesTag && !matchesRaw) return false;
      }

      return true;
    });
  }, [debugLogs, filterText, selectedFilters]);

  useEffect(() => {
    if (filteredLogs.length === 0) {
      hasInitialScrolledRef.current = false;
    }
  }, [filteredLogs.length]);

  useEffect(() => {
    if (autoScroll && filteredLogs.length > 0 && hasInitialScrolledRef.current) {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }
  }, [autoScroll]);

  const exportLogs = useCallback(async () => {
    if (debugLogs.length === 0) return;

    try {
      const fileShareAvailable = await FileSharing.isAvailableAsync();
      if (!fileShareAvailable) {
        Toast.show({
          type: "error",
          text1: "Unable to Export",
          text2: "File sharing is not available on this device.",
        });
        return;
      }

      const content = debugLogs
        .map((entry) => `${entry.timestamp} ${entry.raw}`)
        .join("\n");

      const fileName = `openwink_debug_${new Date().toISOString().replace(/[:.]/g, "-")}.log`;
      const file = new File(Paths.cache, fileName);
      file.writeSync(content);

      await FileSharing.shareAsync(file.uri, {
        mimeType: "text/plain",
      });
    } catch (error) {
      console.error("Error exporting debug logs:", error);
      Toast.show({
        type: "error",
        text1: "Export Failed",
        text2: "Something went wrong while exporting debug logs.",
      });
    }
  }, [debugLogs]);

  const rowBackground = Platform.OS === "ios" ? [listRowBackground(colorTheme.backgroundSecondaryColor)] : undefined;
  const rowColors = { containerColor: colorTheme.backgroundSecondaryColor };
  // compose rows take the theme colour from a list item, swiftui rows from the modifier
  const controlRow = (control: React.ReactElement) => Platform.OS === "android" ? <ListItem colors={rowColors}>{control}</ListItem> : control;
  const sectionTitle = { fontSize: 16, fontFamily: "IBMPlexSans_500Medium" };

  return (
    <View style={{
      flex: 1,
      backgroundColor: colorTheme.backgroundPrimaryColor,
      rowGap: 15,
    }}>
      <Host
        matchContents={{ vertical: true }}
        colorScheme={themeName === "crystalWhite" ? "light" : "dark"}
        seedColor={colorTheme.buttonColor}
      >
        <Column spacing={24} style={{ padding: Platform.OS === "ios" ? 20 : 16, paddingBottom: 0 }} modifiers={Platform.OS === "android" ? [fillMaxWidth()] : undefined}>
          {/* Debug Session Toggle */}
          <FieldGroup.Section>
            <FieldGroup.SectionHeader>
              <RNHostView matchContents>
                <TooltipHeader
                  tooltipContent={
                    <Text style={theme.tooltipContainerText}>
                      Streams real-time diagnostic logs from the OpenWink module over Bluetooth while active. Session remains active while navigating other pages until turned off or disconnected.
                    </Text>
                  }
                  tooltipTitle="Debug Session"
                  titleStyle={sectionTitle}
                />
              </RNHostView>
            </FieldGroup.SectionHeader>

            <ListItem
              trailing={<Switch value={debugActive} disabled={!isConnected} onValueChange={async (isOn) => await toggleDebugSession(!!isOn)} />}
              modifiers={rowBackground}
              colors={rowColors}
            >
              Debug Session
            </ListItem>
          </FieldGroup.Section>

          {/* Log Verbosity Pill Bar */}
          <FieldGroup.Section>
            <FieldGroup.SectionHeader>
              <RNHostView matchContents>
                <TooltipHeader
                  tooltipContent={
                    <Text style={theme.tooltipContainerText}>
                      Controls the verbosity of logs transmitted by the module.{"\n"}
                      Each level includes all higher-severity levels (e.g. Debug includes Info, Warn, and Error).
                    </Text>
                  }
                  tooltipTitle="Log Verbosity"
                  titleStyle={sectionTitle}
                />
              </RNHostView>
            </FieldGroup.SectionHeader>

            {controlRow(
              Platform.OS === "android" ?
                <FlowRow horizontalArrangement={{ spacedBy: 8 }} modifiers={[fillMaxWidth()]}>
                  {
                    LEVEL_OPTIONS.map((opt) => (
                      <FilterChip
                        key={opt.name}
                        selected={opt.level === selectedLevel}
                        enabled={isConnected}
                        onClick={() => handleSelectLevel(opt.level)}
                        colors={{
                          containerColor: colorTheme.backgroundSecondaryColor,
                          labelColor: colorTheme.headerTextColor,
                          selectedContainerColor: colorTheme.buttonColor,
                          selectedLabelColor: colorTheme.buttonTextColor,
                          selectedLeadingIconColor: colorTheme.buttonTextColor,
                        }}
                      >
                        <FilterChip.Label>
                          <NativeText>{opt.name}</NativeText>
                        </FilterChip.Label>
                      </FilterChip>
                    ))
                  }
                </FlowRow>
                : <Picker
                  selection={selectedLevel}
                  onSelectionChange={(level: DebugLevel) => handleSelectLevel(level)}
                  modifiers={[pickerStyle("segmented"), disabled(!isConnected), ...(rowBackground ?? [])]}
                >
                  {
                    LEVEL_OPTIONS.map((opt) => (
                      <NativeText key={opt.name} modifiers={[tag(opt.level)]}>{opt.name}</NativeText>
                    ))
                  }
                </Picker>
            )}
          </FieldGroup.Section>
        </Column>
      </Host>

      {/* Search & Filter Bar */}
      <View style={{
        paddingHorizontal: Platform.OS === "ios" ? 20 : 16,
        display: "flex",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        columnGap: 12,
      }}>
        <SearchBarFilter
          useFilters
          filterTitleText="Filter by Log Level"
          filterables={EMPTY_FILTERABLES}
          searchFilterKey="raw"
          filters={FILTER_LEVELS}
          placeholderText="Filter by tag or message..."
          onFilterTextChange={(text) => setFilterText(text)}
          onFiltersChange={(filters) => setSelectedFilters(filters)}
          onFilteredItemsUpdate={() => { }}
          filterFn={({ itemsToFilter }) => itemsToFilter}
        />
      </View>

      {/* Live Log Viewer Card */}
      <View style={{
        backgroundColor: colorTheme.debugViewColor,
        marginHorizontal: Platform.OS === "ios" ? 20 : 16,
        marginBottom: Platform.OS === "ios" ? 70 + insets.bottom : 0,
        flex: 1,
        borderRadius: 20,
        flexDirection: "column",
        alignItems: "center",
        padding: 10,
        rowGap: 8,
      }}>
        {/* Card Header */}
        <View style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          width: "95%",
        }}>
          <View style={{
            flexDirection: "row",
            alignItems: "center",
            columnGap: 8,
          }}>
            <Text style={{
              color: colorTheme.headerTextColor,
              fontSize: 16,
              fontFamily: Platform.OS === "ios" ? "System" : "IBMPlexSans_500Medium",
              fontWeight: Platform.OS === "ios" ? "600" : undefined,
            }}>
              Debug Logs
            </Text>
            <Text style={{
              color: Platform.OS === "ios" ? `${colorTheme.textColor}99` : colorTheme.disabledButtonColor,
              fontSize: 13,
              fontFamily: Platform.OS === "ios" ? "System" : "IBMPlexSans_400Regular",
              marginTop: 2,
            }}>
              ({filteredLogs.length})
            </Text>
          </View>

          <Host
            matchContents
            colorScheme={themeName === "crystalWhite" ? "light" : "dark"}
            seedColor={colorTheme.buttonColor}
          >
            <Checkbox
              label="Auto Scroll"
              value={autoScroll}
              onValueChange={setAutoScroll}
            />
          </Host>
        </View>

        <View style={{ width: "95%", backgroundColor: `${colorTheme.disabledButtonColor}80`, height: 1.6, borderRadius: 5 }} />

        {/* Log Stream */}
        <ScrollView
          ref={scrollViewRef}
          style={{ width: "95%", flex: 1 }}
          contentContainerStyle={{
            flexGrow: 1,
            rowGap: 6,
            paddingVertical: 4,
            justifyContent: filteredLogs.length === 0 ? "center" : "flex-start",
          }}
          onContentSizeChange={() => {
            if (autoScroll && filteredLogs.length > 0) {
              const isInitial = !hasInitialScrolledRef.current;
              hasInitialScrolledRef.current = true;
              scrollViewRef.current?.scrollToEnd({ animated: !isInitial });
            }
          }}
        >
          {
            filteredLogs.length > 0 ?
              filteredLogs.map((entry) => (
                <DebugLogRow
                  key={entry.id}
                  entry={entry}
                  textColor={colorTheme.textColor}
                  disabledButtonColor={Platform.OS === "ios" ? colorTheme.textColor : colorTheme.disabledButtonColor}
                />
              ))
              : (
                <Text
                  style={{
                    fontSize: 18,
                    fontFamily: Platform.OS === "ios" ? "System" : "IBMPlexSans_500Medium",
                    fontWeight: Platform.OS === "ios" ? "600" : undefined,
                    color: colorTheme.headerTextColor,
                    textAlign: "center",
                  }}
                >
                  {debugLogs.length === 0 ? "No Logs Recorded" : "No Matching Logs"}{"\n"}
                  <Text style={{
                    fontSize: 14,
                    fontFamily: Platform.OS === "ios" ? "System" : "IBMPlexSans_400Regular",
                    fontWeight: Platform.OS === "ios" ? "400" : undefined,
                    color: Platform.OS === "ios" ? `${colorTheme.textColor}99` : colorTheme.disabledButtonColor,
                  }}>
                    {
                      debugLogs.length === 0 ?
                        (isConnected ?
                          (debugActive ? "Waiting for module events..." : "Enable Debug Session above to begin streaming.")
                          : "Connect to module to start a debug session.")
                        : "Try adjusting your search or level filters."
                    }
                  </Text>
                </Text>
              )
          }
        </ScrollView>
      </View>

      <SettingsToolbar
        disabled={debugLogs.length === 0}
        reset={clearDebugLogs}
        save={exportLogs}
        resetText="Clear Logs"
        saveText="Export Logs"
      />
    </View>
  );
}
