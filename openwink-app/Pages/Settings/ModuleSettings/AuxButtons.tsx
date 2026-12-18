import { useColorTheme } from "../../../hooks/useColorTheme";
import { AuxSettingsModal, SettingsToolbar, TooltipHeader, UnsavedChangesModal } from "../../../Components";
import { useNavigation, usePreventRemove } from "@react-navigation/native";
import { Platform, Text, View } from "react-native";
import { useCallback, useEffect, useState } from "react";
import { useBleMonitor } from "../../../Providers/BleMonitorProvider";
import { useBleCommand } from "../../../Providers/BleCommandProvider";
import { useBleConnection } from "../../../Providers/BleConnectionProvider";
import IonIcons from "@expo/vector-icons/Ionicons";
import { FieldGroup, Host, ListItem, RNHostView, Switch, Text as NativeText } from "@expo/ui";
import { listRowBackground, scrollContentBackground } from "@expo/ui/swift-ui/modifiers";
import { AUX_ID, AUX_SWITCH_TYPE, CustomCommandStore } from "../../../Storage";



export function AuxButtons() {
  const { theme, colorTheme, themeName } = useColorTheme();
  const { isConnected } = useBleConnection();
  // const isConnected = true;
  // const auxiliaryButtonsEnabled = true;
  const { auxiliaryButtonsEnabled, aux1Action, aux2Action, aux1Loop, aux2Loop, aux1Type, aux2Type } = useBleMonitor();
  const { setAuxButton, setAuxiliaryButtonStatus } = useBleCommand();

  const [aux1, setAux1] = useState(aux1Action);
  const [aux2, setAux2] = useState(aux2Action);

  const [loop1, setLoop1] = useState(aux1Loop);
  const [loop2, setLoop2] = useState(aux2Loop);

  const [type1, setType1] = useState(aux1Type);
  const [type2, setType2] = useState(aux2Type);

  useEffect(() => {
    setAux1(aux1Action);
    setAux2(aux2Action);
    setLoop1(aux1Loop);
    setLoop2(aux2Loop);
    setType1(aux1Type);
    setType2(aux2Type);
  }, [aux1Action, aux2Action, aux1Loop, aux2Loop, aux1Type, aux2Type]);

  const [auxModalOpen, setAuxModalOpen] = useState(false);
  const [auxToDisplay, setAuxToDisplay] = useState(AUX_ID.AUX1 as AUX_ID);

  const [unsavedChangesModalOpen, setUnsavedChangesModalOpen] = useState(false);

  const updateAuxAction = useCallback(async () => {
    await setAuxButton(AUX_ID.AUX1, aux1, loop1, type1);
    await setAuxButton(AUX_ID.AUX2, aux2, loop2, type2);
  }, [aux1, aux2, loop1, loop2, type1, type2]);

  const resetAuxActions = async () => {
    await setAuxButton(AUX_ID.AUX1, "Left Wink", false, AUX_SWITCH_TYPE.MOMENTARY);
    await setAuxButton(AUX_ID.AUX2, "Right Wink", false, AUX_SWITCH_TYPE.MOMENTARY);
    setAux1("Left Wink");
    setAux2("Right Wink");
    setLoop1(false);
    setLoop2(false);
    setType1(AUX_SWITCH_TYPE.MOMENTARY);
    setType2(AUX_SWITCH_TYPE.MOMENTARY);
  }


  const auxData = [
    {
      id: AUX_ID.AUX1,
      action: aux1,
      looping: loop1,
      type: type1,
      name: "Auxiliary Button #1"
    },
    {
      id: AUX_ID.AUX2,
      action: aux2,
      looping: loop2,
      type: type2,
      name: "Auxiliary Button #2"
    }
  ];


  const unsavedAux1 = (() => {
    if (loop1 !== aux1Loop || type1 !== aux1Type) return true;

    // if both strings, and they dont match
    if (typeof aux1 === "string" && typeof aux1Action === "string" && aux1 !== aux1Action) return true;
    // if theyre different types
    else if ((typeof aux1 === "string" && typeof aux1Action === "object") || (typeof aux1 === "object" && typeof aux1Action === "string")) return true;
    // if theyre both objects, and the names dont match
    else if ((typeof aux1 === "object" && typeof aux1Action === "object") && aux1.name !== aux1Action.name) return true;

    else return false;
  })();

  const unsavedAux2 = (() => {
    if (loop2 !== aux2Loop || type2 !== aux2Type) return true;

    // if both strings, and they dont match
    if (typeof aux2 === "string" && typeof aux2Action === "string" && aux2 !== aux2Action) return true;
    // if theyre different types
    else if ((typeof aux2 === "string" && typeof aux2Action === "object") || (typeof aux2 === "object" && typeof aux2Action === "string")) return true;
    // if theyre both objects, and the names dont match
    else if ((typeof aux2 === "object" && typeof aux2Action === "object") && aux2.name !== aux2Action.name) return true;

    else return false;
  })();

  const navigation = useNavigation();
  usePreventRemove((unsavedAux1 || unsavedAux2) && !unsavedChangesModalOpen, () => setUnsavedChangesModalOpen(true));

  const rowBackground = Platform.OS === "ios" ? [listRowBackground(colorTheme.backgroundSecondaryColor)] : undefined;
  const rowColors = { containerColor: colorTheme.backgroundSecondaryColor, supportingContentColor: `${colorTheme.textColor}99` };
  // ios wraps row icons itself, compose stretches them unless hosted
  const hostIcon = (icon: React.ReactElement) => Platform.OS === "android" ? <RNHostView matchContents>{icon}</RNHostView> : icon;

  return (
    <>
      <View style={{ flex: 1, backgroundColor: colorTheme.backgroundPrimaryColor }}>
        <Host
          style={{ flex: 1 }}
          colorScheme={themeName === "crystalWhite" ? "light" : "dark"}
          seedColor={colorTheme.buttonColor}
        >
          <FieldGroup
            style={{ backgroundColor: colorTheme.backgroundPrimaryColor }}
            modifiers={Platform.OS === "ios" ? [scrollContentBackground("hidden")] : undefined}
          >
            <FieldGroup.Section>
              <FieldGroup.SectionHeader>
                <RNHostView matchContents>
                  <TooltipHeader
                    tooltipContent={
                      <Text style={theme.tooltipContainerText}>
                        Auxiliary Buttons are additional buttons that can be routed anywhere in the car, allowing quick access to commonly used actions. When enabled, the actions and behaviors programmed below will take effect. While disabled, auxiliary button actions will not function.
                      </Text>
                    }
                    tooltipTitle="Auxiliary Buttons"
                    titleStyle={{ fontSize: 16, fontFamily: "IBMPlexSans_500Medium" }}
                    iconStyle={{ marginTop: 0 }}
                  />
                </RNHostView>
              </FieldGroup.SectionHeader>

              <ListItem
                trailing={<Switch value={auxiliaryButtonsEnabled} disabled={!isConnected} onValueChange={async (isOn) => await setAuxiliaryButtonStatus(isOn)} />}
                modifiers={rowBackground}
                colors={rowColors}
              >
                {`Auxiliary Buttons ${auxiliaryButtonsEnabled ? "Enabled" : "Disabled"}`}
              </ListItem>
            </FieldGroup.Section>

            {
              auxData.map((aux) => (
                <FieldGroup.Section key={`${aux.id}-${aux.name}`} title={aux.name}>
                  <ListItem
                    onPress={(!isConnected || !auxiliaryButtonsEnabled) ? undefined : () => { setAuxToDisplay(aux.id); setAuxModalOpen(true); }}
                    trailing={hostIcon(<IonIcons name="chevron-forward" size={20} color={(!isConnected || !auxiliaryButtonsEnabled) ? colorTheme.disabledButtonColor : colorTheme.headerTextColor} />)}
                    modifiers={rowBackground}
                    colors={rowColors}
                  >
                    <NativeText textStyle={(!isConnected || !auxiliaryButtonsEnabled) ? { color: colorTheme.disabledButtonColor } : undefined}>
                      Edit
                    </NativeText>
                  </ListItem>

                  <ListItem
                    supportingText={typeof aux.action === "string" ? aux.action : (aux.action.name || "Deleted Command")}
                    trailing={typeof aux.action === "object" ? hostIcon(<IonIcons name="sparkles-outline" size={16} color={colorTheme.textColor} />) : undefined}
                    modifiers={rowBackground}
                    colors={rowColors}
                  >
                    Selected Action
                  </ListItem>

                  <ListItem
                    supportingText={typeof aux.action === "string" ? "Built-in" : "Custom Macro"}
                    modifiers={rowBackground}
                    colors={rowColors}
                  >
                    Action Type
                  </ListItem>

                  <ListItem
                    supportingText={aux.type === AUX_SWITCH_TYPE.LATCHING ? "Latching" : "Momentary"}
                    modifiers={rowBackground}
                    colors={rowColors}
                  >
                    Button Type
                  </ListItem>

                  <ListItem
                    supportingText={aux.looping ? "Enabled" : "Disabled"}
                    modifiers={rowBackground}
                    colors={rowColors}
                  >
                    Macro Loop
                  </ListItem>

                  {
                    ((aux.id === AUX_ID.AUX1 && unsavedAux1) ||
                      (aux.id === AUX_ID.AUX2 && unsavedAux2)) ?
                      <FieldGroup.SectionFooter>
                        <NativeText textStyle={{ color: "#FFBF00E0" }}>Warning: Unsaved Changes</NativeText>
                      </FieldGroup.SectionFooter>
                      : null
                  }
                </FieldGroup.Section>
              ))
            }
          </FieldGroup>
        </Host>


        <SettingsToolbar
          disabled={!isConnected || !auxiliaryButtonsEnabled}
          reset={resetAuxActions}
          save={updateAuxAction}
          resetText="Reset Auxiliary"
          saveText="Save Settings"
        />

      </View>

      <AuxSettingsModal
        visible={auxModalOpen}
        close={() => setAuxModalOpen(false)}
        setAux={(action, settings) => {
          if (auxToDisplay === AUX_ID.AUX1) {
            setAux1(action);
            setLoop1(settings.looping);
            setType1(settings.switchType);
          } else {
            setAux2(action);
            setLoop2(settings.looping);
            setType2(settings.switchType);
          }

          setAuxModalOpen(false);
        }}
        auxToDisplay={auxToDisplay}
        initialValues={{
          action: auxToDisplay === AUX_ID.AUX1 ? aux1 : aux2,
          buttonType: auxToDisplay === AUX_ID.AUX1 ? type1 : type2,
          looping: auxToDisplay === AUX_ID.AUX1 ? loop1 : loop2,
        }}
      />

      <UnsavedChangesModal
        cancel={() => setUnsavedChangesModalOpen(false)}
        discardChanges={() => {
          setAux1(aux1Action);
          setLoop1(aux1Loop);
          setType1(aux1Type);

          setAux2(aux2Action);
          setLoop2(aux2Loop);
          setType2(aux2Type);

          setUnsavedChangesModalOpen(false);
          navigation.goBack();
        }}
        visible={unsavedChangesModalOpen}
        saveChanges={async () => {
          await updateAuxAction()
          navigation.goBack();
        }}
      />
    </>
  )
}