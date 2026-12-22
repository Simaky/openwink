import { useCallback, useEffect, useReducer, useState } from "react";
import { Platform, Text, View } from "react-native";
import IonIcons from "@expo/vector-icons/Ionicons";
import { useNavigation } from "@react-navigation/native";
import { FieldGroup, Host, ListItem, RNHostView, Row, Slider, Spacer, Text as NativeText } from "@expo/ui";
import { disabled, frame, listRowBackground, pickerStyle, scrollContentBackground, tag } from "@expo/ui/swift-ui/modifiers";
import { fillMaxWidth } from "@expo/ui/jetpack-compose/modifiers";
import { SegmentedButton, SingleChoiceSegmentedButtonRow } from "@expo/ui/jetpack-compose";
import { Image, ImageProps, Picker } from "@expo/ui/swift-ui";

import { TooltipHeader, MiataHeadlights, SettingsToolbar } from "../../../Components";
import { useColorTheme } from "../../../hooks/useColorTheme";
import { useBleCommand } from "../../../Providers/BleCommandProvider";
import { useBleMonitor } from "../../../Providers/BleMonitorProvider";
import { useBleConnection } from "../../../Providers/BleConnectionProvider";
import { cancelAnimation, Easing, useAnimatedReaction, useSharedValue, withDelay, withSequence, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import Toast from "react-native-toast-message";

const MIN = 0;
const MAX = 100;


export function WaveDelaySettings() {

  const { colorTheme, theme, themeName } = useColorTheme();

  const { updateWaveDelayMulti } = useBleCommand();
  const {
    waveDelayMulti,
    leftMoveTime,
    rightMoveTime
  } = useBleMonitor();

  const {
    isConnected
  } = useBleConnection();

  const navigation = useNavigation();

  const [min, setMin] = useState(MIN);

  useEffect(() => {
    setMin(Math.round(waveDelayMulti * 100));
  }, [waveDelayMulti]);

  const leftWaveStatus = useSharedValue(100);
  const rightWaveStatus = useSharedValue(100);

  const [leftWave, setLeftWave] = useState(leftWaveStatus.value);
  const [rightWave, setRightWave] = useState(rightWaveStatus.value);
  const [animationRunning, setAnimationRunning] = useState(false);

  const animateWave = useCallback(() => {
    setAnimationRunning(true);

    cancelAnimation(leftWaveStatus);
    cancelAnimation(rightWaveStatus);

    leftWaveStatus.value = withSequence(
      withTiming(0, { duration: leftMoveTime, easing: Easing.linear }),
      withTiming(100, { duration: leftMoveTime, easing: Easing.linear }),
    );

    rightWaveStatus.value = withDelay(
      leftMoveTime * (min / 100),
      withSequence(
        withTiming(0, { duration: rightMoveTime, easing: Easing.linear }),
        withTiming(100, { duration: rightMoveTime, easing: Easing.linear }),
      )
    );
  }, [min, leftMoveTime, rightMoveTime]);

  useAnimatedReaction(
    () => Math.round(leftWaveStatus.value),
    (value, previous) => {
      if (value !== previous) {
        scheduleOnRN(setLeftWave, value);
      }
    },
  );
  useAnimatedReaction(
    () => Math.round(rightWaveStatus.value),
    (value, previous) => {
      if (value !== previous) {
        scheduleOnRN(setRightWave, value);
      }
    },
  );

  useEffect(() => {
    return () => {
      cancelAnimation(leftWaveStatus);
      cancelAnimation(rightWaveStatus);
    };
  }, [leftWaveStatus, rightWaveStatus]);

  useEffect(() => {
    if (rightWave === 100) setAnimationRunning(false);
  }, [rightWave]);


  const presets = [
    { value: 0.25, name: "Fast" },
    { value: 0.5, name: "Medium" },
    { value: 0.75, name: "Slow" },
    { value: 1.0, name: "Slowest" },
  ];

  const rowBackground = Platform.OS === "ios" ? [listRowBackground(colorTheme.backgroundSecondaryColor)] : undefined;
  const rowColors = { containerColor: colorTheme.backgroundSecondaryColor };
  // ios wraps row icons itself, compose stretches them unless hosted
  const hostIcon = (icon: React.ReactElement<{ size: number; color: string }>, symbol?: ImageProps["systemName"]) => Platform.OS === "android" ?
    <RNHostView matchContents>{icon}</RNHostView>
    : symbol ? <Image systemName={symbol} size={icon.props.size - 3} color={icon.props.color} modifiers={[frame({ width: icon.props.size + 6, height: icon.props.size })]} /> : icon;
  // compose rows take the theme colour from a list item, swiftui rows from the modifier
  const controlRow = (control: React.ReactElement) => Platform.OS === "android" ? <ListItem colors={rowColors}>{control}</ListItem> : control;
  const sectionTitle = { fontSize: 16, fontFamily: "IBMPlexSans_500Medium" };
  const testDelay = (
    <ListItem
      onPress={(!isConnected || animationRunning) ? undefined : () => animateWave()}
      trailing={hostIcon(<IonIcons size={20} name="play" color={(!isConnected || animationRunning) ? colorTheme.disabledButtonColor : colorTheme.headerTextColor} />, "play.fill")}
      modifiers={rowBackground}
      colors={rowColors}
    >
      <NativeText textStyle={(!isConnected || animationRunning) ? { color: colorTheme.disabledButtonColor } : undefined}>
        Test Delay
      </NativeText>
    </ListItem>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colorTheme.backgroundPrimaryColor }}>
      <View style={{ alignItems: "center", paddingTop: 15 }}>
        <MiataHeadlights
          leftStatus={leftWave / 100}
          rightStatus={rightWave / 100}
        />
      </View>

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
                      Delay between when each headlight actuates in a wave animation. At 100%, the animation waits for the first headlight to move completely before activating the second one. At 0%, it does not wait (acting similar to a “blink”).
                    </Text>
                  }
                  tooltipTitle="Delay Percentage"
                  titleStyle={sectionTitle}
                />
              </RNHostView>
            </FieldGroup.SectionHeader>

            {controlRow(
              <Slider
                value={min}
                min={MIN}
                max={MAX}
                onValueChange={(value) => setMin(Math.round(value))}
                disabled={!isConnected || animationRunning}
                modifiers={rowBackground}
              />
            )}

            {Platform.OS === "android" && testDelay}

            <FieldGroup.SectionFooter>
              <Row modifiers={Platform.OS === "android" ? [fillMaxWidth()] : undefined}>
                <NativeText textStyle={{ color: `${colorTheme.textColor}99` }}>Faster</NativeText>
                <Spacer flexible />
                <NativeText textStyle={{ color: `${colorTheme.textColor}99` }}>{`${min}%`}</NativeText>
                <Spacer flexible />
                <NativeText textStyle={{ color: `${colorTheme.textColor}99` }}>Slower</NativeText>
              </Row>
            </FieldGroup.SectionFooter>
          </FieldGroup.Section>

          {
            Platform.OS === "ios" &&
            <FieldGroup.Section>
              {testDelay}
            </FieldGroup.Section>
          }

          <FieldGroup.Section>
            <FieldGroup.SectionHeader>
              <RNHostView matchContents>
                <TooltipHeader
                  tooltipContent={
                    <Text style={theme.tooltipContainerText}>
                      Choose from pre-defined quick presets.{"\n"}Fast = 25%{"\n"}Medium = 50%{"\n"}Slow = 75%{"\n"}Slowest = 100%
                    </Text>
                  }
                  tooltipTitle="Delay Presets"
                  titleStyle={sectionTitle}
                />
              </RNHostView>
            </FieldGroup.SectionHeader>

            {controlRow(
              Platform.OS === "android" ?
                <SingleChoiceSegmentedButtonRow>
                  {
                    presets.map((obj) => (
                      <SegmentedButton
                        key={obj.name}
                        selected={obj.value === min / 100}
                        enabled={isConnected}
                        onClick={() => setMin(obj.value * 100)}
                      >
                        <SegmentedButton.Label>
                          <NativeText>{obj.name}</NativeText>
                        </SegmentedButton.Label>
                      </SegmentedButton>
                    ))
                  }
                </SingleChoiceSegmentedButtonRow>
                : <Picker
                  selection={min}
                  onSelectionChange={(value: number) => setMin(value)}
                  modifiers={[pickerStyle("segmented"), disabled(!isConnected), ...(rowBackground ?? [])]}
                >
                  {
                    presets.map((obj) => (
                      <NativeText key={obj.name} modifiers={[tag(obj.value * 100)]}>{obj.name}</NativeText>
                    ))
                  }
                </Picker>
            )}
          </FieldGroup.Section>

          {
            Platform.OS === "ios" &&
            <FieldGroup.Section>
              <FieldGroup.SectionFooter>
                <Spacer size={60} />
              </FieldGroup.SectionFooter>
            </FieldGroup.Section>
          }
        </FieldGroup>
      </Host>


      <SettingsToolbar
        disabled={!isConnected}
        reset={() => updateWaveDelayMulti(0.5).then(() => {
          Toast.show({
            type: "success",
            visibilityTime: 3000,
            text1: "Success",
            text2: `Successfully reset wave delay to 50%.`,
          });
        }).catch(() => {
          Toast.show({
            type: "error",
            visibilityTime: 5000,
            text1: "Error Updating",
            text2: "Unable to update wave delay at this time, please try again.",
          });
        })}
        save={() => updateWaveDelayMulti(min / 100).then(() => {
          Toast.show({
            type: "success",
            visibilityTime: 3000,
            text1: "Success",
            text2: `Successfully reset wave delay to ${min}%.`,
          });
        }).catch(() => {
          Toast.show({
            type: "error",
            visibilityTime: 5000,
            text1: "Error Updating",
            text2: "Unable to update wave delay at this time, please try again.",
          });
        })}
        resetText="Reset Delay"
        saveText="Save Delay"
      />

    </View>
  )

}