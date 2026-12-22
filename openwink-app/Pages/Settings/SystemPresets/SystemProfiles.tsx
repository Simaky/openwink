import { ConfirmationModal, ExportModal, SearchBarFilter, TooltipHeader, ExportSettingOptions } from "../../../Components";
import { useColorTheme } from "../../../hooks/useColorTheme";
import { useNavigation } from "@react-navigation/native";
import { ImageSourcePropType, Platform, Text, View } from "react-native";
import { useCallback, useEffect, useState } from "react";
import { SettingsPreset, SettingsPresetsStore } from "../../../Storage/SettingsPresetsStore";
import IonIcons from "@expo/vector-icons/Ionicons";
import { CreatePresetModal } from "./CreatePresetModal";
import { ApplyConfirmationModal } from "./ApplyConfirmationModal";
import * as DocumentPicker from "expo-document-picker";
import { File } from "expo-file-system";
import RNHapticFeedback from "react-native-haptic-feedback";
import Toast from "react-native-toast-message";
import { FieldGroup, Host, ListItem } from "@expo/ui";
import { buttonBorderShape, buttonStyle, contentShape, controlSize, foregroundStyle, imageScale, labelStyle, listRowBackground, onLongPressGesture, onTapGesture, scrollContentBackground, scrollDismissesKeyboard, shapes, tint } from "@expo/ui/swift-ui/modifiers";
import { Button as SwiftButton, HStack, Spacer, SwipeActions, Text as SwiftText, VStack } from "@expo/ui/swift-ui";
import { combinedClickable } from "@expo/ui/jetpack-compose/modifiers";
import { Icon, IconButton, Row as ComposeRow } from "@expo/ui/jetpack-compose";

export function SystemProfiles() {
  const { theme, colorTheme, themeName } = useColorTheme();
  const [presets, setAllPresets] = useState([] as SettingsPreset[]);
  const [filteredPresets, setFilteredPresets] = useState([] as SettingsPreset[]);
  const [profileNameForEdit, setProfileNameForEdit] = useState<string | undefined>(undefined);
  const [profileNameForExport, setProfileNameForExport] = useState("");

  const [confirmationModalOpen, setConfirmationModalOpen] = useState(false);
  const [deleteConfirmationOpen, setDeleteConfirmationOpen] = useState(false);
  const [exportOptionsOpen, setExportOptionsOpen] = useState(false);

  const [importProfileData, setImportProfileData] = useState(null as null | Partial<Record<(keyof ExportSettingOptions) | "profileName", any>>);
  const [importConfirmModalOpen, setImportConfirmModalOpen] = useState(false);

  const [presetToApply, setPresetToApply] = useState<string | null>(null);
  const [androidIcons, setAndroidIcons] = useState([] as ImageSourcePropType[]);
  const applyModalOpen = presetToApply !== null;

  const navigation = useNavigation();

  const fetchProfiles = () => {
    const allPresets = SettingsPresetsStore.getAll();
    setAllPresets(allPresets);
    setFilteredPresets(allPresets);
  }


  const applyProfileFromImport = useCallback(async (passedData?: Partial<Record<(keyof ExportSettingOptions) | "profileName", any>>) => {
    const jsonData = importProfileData || passedData;

    if (!jsonData) return;

    const presetObject: Partial<SettingsPreset> = {};
    presetObject.name = jsonData.profileName;

    // Easy case
    if (jsonData.appTheme)
      presetObject.colorTheme = jsonData.appTheme;

    if (jsonData.autoConnection !== undefined)
      presetObject.autoConnect = jsonData.autoConnection;

    if (jsonData.orientation !== undefined)
      presetObject.headlightOrientation = jsonData.orientation;




    if (jsonData.sleepyEyeConfig) {
      presetObject.sleepyEye = {
        left: jsonData.sleepyEyeConfig.left,
        right: jsonData.sleepyEyeConfig.right,
      }
    }



    if (jsonData.waveDelayConfig !== undefined)
      presetObject.customWaveMultiplier = jsonData.waveDelayConfig;


    if (jsonData.auxButtonConfig)
      presetObject.auxBtnConfig = {
        enabled: jsonData.auxButtonConfig.enabled,
        one: {
          type: jsonData.auxButtonConfig.auxOne.switchType,
          action: jsonData.auxButtonConfig.auxOne.pressAction,
          loop: jsonData.auxButtonConfig.auxOne.actionLoop,
        },
        two: {
          type: jsonData.auxButtonConfig.auxTwo.switchType,
          action: jsonData.auxButtonConfig.auxTwo.pressAction,
          loop: jsonData.auxButtonConfig.auxTwo.actionLoop,
        }
      }


    if (jsonData.customCommands)
      presetObject.customCommands = jsonData.customCommands;

    if (jsonData.pairing) {
      presetObject.deviceUUID = jsonData.pairing.pairingKey;
      presetObject.deviceMAC = jsonData.pairing.mac;
      presetObject.firmwareVersion = jsonData.pairing.firmwareVersion;
    }

    if (jsonData.oemButtonConfig) {
      presetObject.customOEMButtonEnabled = jsonData.oemButtonConfig.enabled;
      presetObject.customOEMBypassEnabled = jsonData.oemButtonConfig.headlightBypassEnabled;
      presetObject.customOEMButtonDelay = jsonData.oemButtonConfig.pressInterval;
      presetObject.customOEMButtons = jsonData.oemButtonConfig.pressActions;
    }

    if (jsonData.quickLinkSettings)
      presetObject.quickLinks = jsonData.quickLinkSettings;

    SettingsPresetsStore.createFromData(presetObject);

    fetchProfiles();

    setImportConfirmModalOpen(false);
    setImportProfileData(null);

    Toast.show({
      type: "success",
      text1: `Import Success`,
      text2: `Profile '${presetObject.name}' successfully imported.`,
    });
  }, [importProfileData]);

  const importSettings = async () => {
    const pickerResult = await DocumentPicker.getDocumentAsync({ type: "application/json", copyToCacheDirectory: true, multiple: false });
    if (pickerResult.canceled)
      return Toast.show({
        type: "info",
        text1: "Import Canceled",
        text2: "Profile import was canceled. No action was taken."
      });

    let jsonData: Partial<Record<(keyof ExportSettingOptions) | "profileName", any>>;
    try {
      const fileData = await new File(pickerResult.assets[0].uri).text();
      jsonData = JSON.parse(fileData);
    } catch {
      return Toast.show({
        type: "error",
        text1: "Incorrect File Format",
        text2: "The provided file could not be read as a valid settings profile.",
      });
    }

    if (!jsonData.profileName) {
      return Toast.show({
        type: "error",
        text1: "Incorrect File Format",
        text2: "The provided file does not contain the correct information to import a settings profile.",
      });
    }


    // Profile of name already exists, prompt user to confirm
    // importing will overwrite settings of existing preset
    if (SettingsPresetsStore.existsByName(jsonData.profileName)) {
      setImportProfileData(jsonData);
      setImportConfirmModalOpen(true);
    } else applyProfileFromImport(jsonData);

  }


  const deleteProfile = (name: string) => {
    SettingsPresetsStore.deletePreset(name);
    fetchProfiles();
  }

  useEffect(() => {
    fetchProfiles();
  }, []);

  useEffect(() => {
    if (Platform.OS !== "android") return;
    Promise.all([
      IonIcons.getImageSource("add", 24, colorTheme.headerTextColor),
      IonIcons.getImageSource("download-outline", 24, colorTheme.headerTextColor),
      IonIcons.getImageSource("share-social-outline", 20, colorTheme.headerTextColor),
      IonIcons.getImageSource("close", 20, colorTheme.headerTextColor),
    ]).then((icons) => setAndroidIcons(icons as ImageSourcePropType[]));
  }, []);

  const rowBackground = Platform.OS === "ios" ? [listRowBackground(colorTheme.backgroundSecondaryColor)] : undefined;
  const rowColors = { containerColor: colorTheme.backgroundSecondaryColor };


  return (
    <>
      <View style={[theme.container, Platform.OS === "ios" && { paddingBottom: 0 }]}>
        <TooltipHeader
          tooltipTitle="System Profiles"
          titleStyle={{ marginLeft: Platform.OS === "ios" ? 21 : 32 }}
          tooltipContent={
            <Text style={theme.tooltipContainerText}>
              Presets save your settings and device pairing, making it easy to switch between multiple cars or settings setups.
            </Text>
          }
        />

        <View style={{
          width: "100%",
          display: "flex",
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: 5,
          columnGap: 10,
          zIndex: 1,
        }}>

          <Host
            matchContents
            colorScheme={themeName === "crystalWhite" ? "light" : "dark"}
            seedColor={colorTheme.buttonColor}
          >
            {
              Platform.OS === "ios" ? (
                <SwiftButton
                  label="Create Profile"
                  systemImage="plus"
                  onPress={() => setConfirmationModalOpen(true)}
                  modifiers={[labelStyle("iconOnly"), buttonStyle("glass"), buttonBorderShape("circle"), controlSize("large"), tint(colorTheme.headerTextColor)]}
                />
              ) : (
                androidIcons.length > 0 ?
                  <IconButton onClick={() => setConfirmationModalOpen(true)}>
                    <Icon source={androidIcons[0]} tint={colorTheme.headerTextColor} size={24} />
                  </IconButton>
                  : <></>
              )
            }
          </Host>

          <SearchBarFilter
            filterables={presets}
            searchFilterKey="name"
            placeholderText="Search for profiles..."
            useFilters={false}
            onFilterTextChange={(filterText) => { }}
            onFilteredItemsUpdate={(filteredItems) => {
              setFilteredPresets(filteredItems);
            }}
          />

          <Host
            matchContents
            colorScheme={themeName === "crystalWhite" ? "light" : "dark"}
            seedColor={colorTheme.buttonColor}
          >
            {
              Platform.OS === "ios" ? (
                <SwiftButton
                  label="Import"
                  systemImage="square.and.arrow.down"
                  onPress={() => importSettings()}
                  modifiers={[labelStyle("iconOnly"), buttonStyle("glass"), buttonBorderShape("circle"), controlSize("large"), tint(colorTheme.headerTextColor)]}
                />
              ) : (
                androidIcons.length > 1 ?
                  <IconButton onClick={() => importSettings()}>
                    <Icon source={androidIcons[1]} tint={colorTheme.headerTextColor} size={24} />
                  </IconButton>
                  : <></>
              )
            }
          </Host>
        </View>


        <Host
          style={{ flex: 1, alignSelf: "stretch", marginHorizontal: Platform.OS === "ios" ? -15 : 0 }}
          colorScheme={themeName === "crystalWhite" ? "light" : "dark"}
          seedColor={colorTheme.buttonColor}
        >
          <FieldGroup
            style={{ backgroundColor: colorTheme.backgroundPrimaryColor }}
            modifiers={Platform.OS === "ios" ? [scrollContentBackground("hidden"), scrollDismissesKeyboard("interactively")] : undefined}
          >
            <FieldGroup.Section>
              {
                (presets.length > 0) ?
                  filteredPresets.map((preset) => {
                    const editPreset = () => { setProfileNameForEdit(preset.name); setConfirmationModalOpen(true); RNHapticFeedback.trigger("longPress", { ignoreAndroidSystemSettings: false }); };
                    return Platform.OS === "ios" ? (
                      // tap and long press live on the text, share and delete are their own native buttons
                      <SwipeActions key={`${preset.name}-${preset.createdAt}`}>
                        <HStack spacing={20} modifiers={rowBackground}>
                          <HStack modifiers={[contentShape(shapes.rectangle()), onTapGesture(() => setPresetToApply(preset.name)), onLongPressGesture(editPreset)]}>
                            <VStack alignment="leading" spacing={2}>
                              <SwiftText>{preset.name}</SwiftText>
                              <SwiftText modifiers={[foregroundStyle({ type: "hierarchical", style: "secondary" })]}>
                                {`Modified ${new Date(preset.updatedAt).toLocaleDateString()}`}
                              </SwiftText>
                            </VStack>
                            <Spacer />
                          </HStack>
                          <SwiftButton
                            label="Share"
                            systemImage="square.and.arrow.up"
                            onPress={() => { setProfileNameForExport(preset.name); setExportOptionsOpen(true); }}
                            modifiers={[labelStyle("iconOnly"), buttonStyle("borderless"), imageScale("large"), tint(colorTheme.headerTextColor)]}
                          />
                          <SwiftButton
                            label="Delete"
                            systemImage="trash"
                            role="destructive"
                            onPress={() => { setProfileNameForEdit(preset.name); setDeleteConfirmationOpen(true) }}
                            modifiers={[labelStyle("iconOnly"), buttonStyle("borderless"), imageScale("large"), tint(colorTheme.warning)]}
                          />
                        </HStack>
                        <SwipeActions.Actions allowsFullSwipe={false}>
                          <SwiftButton label="Delete" systemImage="trash" onPress={() => { setProfileNameForEdit(preset.name); setDeleteConfirmationOpen(true) }} modifiers={[tint(colorTheme.warning)]} />
                        </SwipeActions.Actions>
                      </SwipeActions>
                    ) : (
                      <ListItem
                        key={`${preset.name}-${preset.createdAt}`}
                        // compose needs one modifier for both presses
                        supportingText={`Modified ${new Date(preset.updatedAt).toLocaleDateString()}`}
                        trailing={androidIcons.length > 3 &&
                          <ComposeRow>
                            <IconButton onClick={() => { setProfileNameForExport(preset.name); setExportOptionsOpen(true); }}>
                              <Icon source={androidIcons[2]} tint={colorTheme.headerTextColor} size={20} />
                            </IconButton>
                            <IconButton onClick={() => { setProfileNameForEdit(preset.name); setDeleteConfirmationOpen(true) }}>
                              <Icon source={androidIcons[3]} tint={colorTheme.headerTextColor} size={20} />
                            </IconButton>
                          </ComposeRow>
                        }
                        modifiers={[combinedClickable({ onClick: () => setPresetToApply(preset.name), onLongClick: editPreset })]}
                        colors={rowColors}
                      >
                        {preset.name}
                      </ListItem>
                    )
                  })
                  : <ListItem
                    supportingText={Platform.OS === "ios" ? <SwiftText modifiers={[foregroundStyle({ type: "hierarchical", style: "secondary" })]}>Create one above!</SwiftText> : "Create one above!"}
                    modifiers={rowBackground}
                    colors={rowColors}
                  >
                    No Profiles Created
                  </ListItem>
              }
            </FieldGroup.Section>
          </FieldGroup>
        </Host>


      </View>

      <CreatePresetModal
        close={() => { setConfirmationModalOpen(false); setProfileNameForEdit(undefined); fetchProfiles(); }}
        visible={confirmationModalOpen}
        startPresetName={profileNameForEdit}
      />

      <ApplyConfirmationModal
        visible={applyModalOpen}
        close={() => setPresetToApply(null)}
        presetName={presetToApply || ""}
      />


      <ConfirmationModal
        visible={importConfirmModalOpen}
        header="Are you sure?"
        body={`The profile '${importProfileData?.profileName}' already exists. Importing this profile will overwrite the existing profile. Continue?`}
        cancelButton="Cancel"
        confirmButton="Confirm"
        onRequestClose={() => { setImportProfileData(null); setImportConfirmModalOpen(false); }}
        onConfirm={() => applyProfileFromImport()}
      />


      <ConfirmationModal
        body={`Are you sure you want to delete the profile '${profileNameForEdit}'? This cannot be undone.`}
        header="Are you sure?"
        animationType="fade"
        cancelButton="Cancel"
        confirmButton="Delete"
        visible={deleteConfirmationOpen}
        onRequestClose={() => { setDeleteConfirmationOpen(false); setProfileNameForEdit(undefined); }}
        onConfirm={() => { deleteProfile(profileNameForEdit!); setDeleteConfirmationOpen(false); setProfileNameForEdit(undefined); }}
      />

      <ExportModal
        visible={exportOptionsOpen}
        profile={profileNameForExport}
        close={() => setExportOptionsOpen(false)}
      />
    </>
  )
}