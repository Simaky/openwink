import { useCallback, useEffect, useReducer, useState } from "react";
import { Text, View, Pressable } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import VerticalSlider from "rn-vertical-slider-matyno";
import { Checkbox, Column, FieldGroup, RNHostView, Text as NativeText, Spacer } from "@expo/ui";
import { listRowBackground, scrollContentBackground } from "@expo/ui/swift-ui/modifiers";

import { TooltipHeader, TOOLTIP_CLOSE_DURATION, MiataHeadlights, SegmentedControl, SettingsToolbar, ThemeHost } from "../../../Components";
import { useColorTheme } from "../../../hooks/useColorTheme";
import { useBleMonitor } from "../../../Providers/BleMonitorProvider";
import { useBleCommand } from "../../../Providers/BleCommandProvider";
import { useBleConnection } from "../../../Providers/BleConnectionProvider";
import MaterialDesignIcons from "@react-native-vector-icons/material-design-icons";
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from "react-native-reanimated";
import Tooltip from "react-native-walkthrough-tooltip";
import Toast from "react-native-toast-message";

const QUICK_PRESETS = [{ type: "High", value: 75 }, { type: "Middle", value: 50 }, { type: "Low", value: 25 }];

export function SleepyEyeSettings() {

  const { colorTheme, theme } = useColorTheme();

  const [coarseAdjust, setCoarseAdjust] = useState(false);

  const {
    isConnected
  } = useBleConnection();

  const {
    leftSleepyEye,
    rightSleepyEye,
    leftRightSwapped,
  } = useBleMonitor();

  const {
    setSleepyEyeValues,
  } = useBleCommand();

  const disabledStatus = (!isConnected);

  const [leftActive, setLeftActive] = useState(false);
  const [rightActive, setRightActive] = useState(false);

  const [tutorialWalkthroughIndex, setTutorialWalkthroughIndex] = useState(-1);

  const [positionTooltipOpen, setPositionTooltipOpen] = useState(false);

  const [headlightPosition, dispatchHeadlightPosition] = useReducer((state: { left: number; right: number }, action: { side: "left" | "right"; percentage: number }) => {
    if (action.side === "left") {
      return {
        ...state,
        left: action.percentage,
      }
    } else {
      return {
        ...state,
        right: action.percentage,
      }
    }
  }, { left: leftSleepyEye, right: rightSleepyEye });

  useEffect(() => {
    dispatchHeadlightPosition({ side: "left", percentage: leftSleepyEye });
    dispatchHeadlightPosition({ side: "right", percentage: rightSleepyEye });
  }, [leftSleepyEye, rightSleepyEye]);

  const offset = useSharedValue(0);

  useFocusEffect(
    useCallback(() => {
      if (disabledStatus) return;
      offset.value = 0;

      offset.value = withRepeat(
        withSequence(
          withTiming(-12, { duration: 550 }),
          withTiming(0, { duration: 550 }),
        ),
        2,
        false,
      );
    }, [disabledStatus])
  );


  const up = useAnimatedStyle(() => ({
    transform: [{ translateY: offset.value }],
  }));
  const down = useAnimatedStyle(() => ({
    transform: [{ translateY: -offset.value }],
  }));

  return (
    <View style={{ flex: 1, backgroundColor: colorTheme.backgroundPrimaryColor }}>

      <View
        style={{
          alignItems: "center",
          rowGap: 18,
          paddingTop: 15,
          paddingHorizontal: 15,
          zIndex: 1,
        }}
      >
        <TooltipHeader
          parentControl={{
            setTooltipOpen: setPositionTooltipOpen,
            tooltipOpen: positionTooltipOpen,
          }}
          tooltipContent={
            <>
              <Text style={theme.tooltipContainerText}>
                Position of the headlights when the module is in Sleepy Eye Mode, measured from the lowered headlight state.{"\n"}
                25% = ~25% raised{"\n"}
                75% = ~75% raised
              </Text>

              <View
                style={{
                  width: "100%",
                  marginVertical: 3,
                }}
              >
                <Pressable
                  style={{
                    padding: 5,
                  }}
                  hitSlop={15}
                  onPress={() => {
                    setPositionTooltipOpen(false);
                    setTimeout(() => setTutorialWalkthroughIndex(0), TOOLTIP_CLOSE_DURATION);
                  }}
                >
                  {({ pressed }) => (
                    <Text
                      style={{
                        textAlign: "center",
                        ...theme.fontMedium,
                        fontSize: 16,
                        textDecorationColor: pressed ? colorTheme.buttonColor : colorTheme.headerTextColor,
                        textDecorationLine: "underline",
                        textDecorationStyle: "solid",
                        color: pressed ? colorTheme.buttonColor : colorTheme.headerTextColor,
                      }}
                    >
                      View Tutorial
                    </Text>
                  )}
                </Pressable>

              </View>
            </>
          }
          tooltipTitle="Headlight Position"
          titleStyle={{ marginLeft: 16 }}
        />

        <View
          style={{
            width: "100%",
            alignItems: "center",
            rowGap: 5,
          }}
        >
          <View style={{
            width: "100%",
            flexDirection: "column",
            position: "relative",
          }}>

            <View
              style={{
                position: "absolute",
                left: 10,
                zIndex: 1,
              }}
              onTouchStart={() => setLeftActive(!disabledStatus && tutorialWalkthroughIndex === -1)}
              onTouchEnd={() => { setLeftActive(false); }}
              onTouchCancel={() => { setLeftActive(false); }}
            >
              <VerticalSlider
                value={leftRightSwapped ? headlightPosition["left"] : headlightPosition["right"]}
                max={99}
                min={1}
                step={coarseAdjust ? 15 : 1}
                ballIndicatorColor="orange"
                height={155}
                width={180}
                borderRadius={0}
                onChange={(value) => dispatchHeadlightPosition({ side: leftRightSwapped ? "left" : "right", percentage: value })}
                disabled={disabledStatus || tutorialWalkthroughIndex !== -1}
                animationDuration={50}
                maximumTrackTintColor="#00000000"
                minimumTrackTintColor="#00000000"
                shadowProps={{
                  shadowColor: "#00000000"
                }}
              />
            </View>

            <View
              style={{
                position: "absolute",
                zIndex: 2,
                left: 20,
                top: 0,
                height: "100%",
                width: 50,
                alignItems: "center",
                justifyContent: "space-between",
                flexDirection: "column",
              }}
            >


              {/* Tutorial Second Item: Describes fine control with arrows (individual steps) */}
              <Tooltip
                isVisible={tutorialWalkthroughIndex === 1}
                contentStyle={[theme.tooltipContainer, {
                  maxWidth: 210,
                  width: "500%",
                  height: "auto",
                  zIndex: 200,
                  boxShadow: [{
                    offsetX: 2,
                    offsetY: 2,
                    blurRadius: 5,
                    color: colorTheme.backgroundPrimaryColor,
                  }]
                }]}
                content={
                  <View>
                    <Text
                      style={theme.tooltipContainerText}
                    >
                      To adjust headlight position with fine control, tap on the up and down arrows.
                    </Text>

                    <View
                      style={{
                        width: "100%",
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "center",
                        paddingBottom: 6,
                        columnGap: 15,
                      }}
                    >
                      <Pressable
                        style={{
                          padding: 5,
                        }}
                        hitSlop={15}
                        onPress={() => {
                          setTutorialWalkthroughIndex((prev) => prev - 1);
                        }}
                      >
                        {({ pressed }) => (
                          <Text
                            style={{
                              ...theme.fontMedium,
                              fontSize: 16,
                              textDecorationColor: pressed ? colorTheme.buttonColor : colorTheme.headerTextColor,
                              textDecorationLine: "underline",
                              textDecorationStyle: "solid",
                              color: pressed ? colorTheme.buttonColor : colorTheme.headerTextColor,
                            }}
                          >
                            Back
                          </Text>
                        )}
                      </Pressable>


                      <Pressable
                        style={{
                          padding: 5,
                        }}
                        hitSlop={15}
                        onPressOut={(ev) => {
                          ev.preventDefault();
                          setTutorialWalkthroughIndex(-1)
                        }}
                      >
                        {({ pressed }) => (
                          <Text
                            style={{
                              // textAlign: "center",
                              ...theme.fontMedium,
                              fontSize: 16,
                              textDecorationColor: pressed ? colorTheme.buttonColor : colorTheme.headerTextColor,
                              textDecorationLine: "underline",
                              textDecorationStyle: "solid",
                              color: pressed ? colorTheme.buttonColor : colorTheme.headerTextColor,
                            }}
                          >
                            Close
                          </Text>
                        )}
                      </Pressable>


                      <Pressable
                        style={{
                          padding: 5,
                        }}
                        hitSlop={15}
                        onPress={() => {
                          setTutorialWalkthroughIndex((prev) => prev + 1);
                        }}
                      >
                        {({ pressed }) => (
                          <Text
                            style={{
                              ...theme.fontMedium,
                              fontSize: 16,
                              textDecorationColor: pressed ? colorTheme.buttonColor : colorTheme.headerTextColor,
                              textDecorationLine: "underline",
                              textDecorationStyle: "solid",
                              color: pressed ? colorTheme.buttonColor : colorTheme.headerTextColor,
                            }}
                          >
                            Next
                          </Text>
                        )}
                      </Pressable>
                    </View>
                  </View>
                }
                closeOnBackgroundInteraction={false}
                closeOnContentInteraction={false}
                closeOnChildInteraction={false}
                onClose={() => setTutorialWalkthroughIndex(-1)}
                placement="right"
                backgroundColor="transparent"
                showChildInTooltip
                childContentSpacing={10}
              >
                <Animated.View
                  style={up}
                >
                  <Pressable
                    hitSlop={10}
                    disabled={disabledStatus || tutorialWalkthroughIndex !== -1}
                    onPress={() =>
                      dispatchHeadlightPosition({
                        side: leftRightSwapped ? "left" : "right",
                        percentage: (
                          (leftRightSwapped ? headlightPosition.left : headlightPosition.right) + (coarseAdjust ? 15 : 1) > 99)
                          ? 99
                          : (leftRightSwapped ? headlightPosition.left : headlightPosition.right) + (coarseAdjust ? 15 : 1),
                      })
                    }
                  >
                    {({ pressed }) => (
                      <MaterialDesignIcons
                        size={(leftActive) ? 35 : 30}
                        color={disabledStatus ? colorTheme.disabledButtonColor : (pressed && tutorialWalkthroughIndex === -1) ? colorTheme.buttonColor : colorTheme.headerTextColor}
                        name="chevron-triple-up"
                      />
                    )}
                  </Pressable>
                </Animated.View>
              </Tooltip>


              <Text
                style={{
                  color: disabledStatus ? colorTheme.disabledButtonColor : colorTheme.headerTextColor,
                  ...theme.fontBold,
                  fontSize: leftActive ? 16 : 14,
                  textShadowColor: leftActive ? colorTheme.disabledButtonColor : `#00000000`,
                  textShadowOffset: leftActive ? { height: 2, width: 2 } : undefined,
                  textShadowRadius: leftActive ? 3 : undefined,
                }}
              >
                {leftRightSwapped ? headlightPosition.left : headlightPosition.right}%
              </Text>

              <Animated.View
                style={down}
              >
                <Pressable
                  hitSlop={10}
                  disabled={disabledStatus || tutorialWalkthroughIndex !== -1}
                  onPress={() =>
                    dispatchHeadlightPosition({
                      side: leftRightSwapped ? "left" : "right",
                      percentage: (
                        (leftRightSwapped ? headlightPosition.left : headlightPosition.right) - (coarseAdjust ? 15 : 1) < 1)
                        ? 1
                        : (leftRightSwapped ? headlightPosition.left : headlightPosition.right) - (coarseAdjust ? 15 : 1),
                    })
                  }
                >
                  {({ pressed }) => (
                    <MaterialDesignIcons
                      size={(leftActive) ? 35 : 30}
                      color={disabledStatus ? colorTheme.disabledButtonColor : (pressed && tutorialWalkthroughIndex === -1) ? colorTheme.buttonColor : colorTheme.headerTextColor}
                      name="chevron-triple-down" />
                  )
                  }
                </Pressable>
              </Animated.View>

            </View>


            {/* Tutorial First Item: Describes drag usage */}
            <Tooltip
              isVisible={tutorialWalkthroughIndex === 0}
              arrowStyle={{
                left: 10,
              }}
              contentStyle={[theme.tooltipContainer, {
                left: -40,
                maxWidth: 210,
                width: "500%",
                height: "auto",
                zIndex: 200,
                boxShadow: [{
                  offsetX: 2,
                  offsetY: 2,
                  blurRadius: 5,
                  color: colorTheme.backgroundPrimaryColor,
                }]
              }]}
              content={
                <View>
                  <Text
                    style={theme.tooltipContainerText}
                  >
                    Swipe up and down to drag the headlight into the desired Sleepy Eye position.
                  </Text>

                  <View
                    style={{
                      width: "100%",
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "center",
                      paddingBottom: 4,
                      columnGap: 15,
                    }}
                  >
                    <Pressable
                      style={{
                        padding: 5,
                      }}
                      hitSlop={15}
                      onPressOut={(ev) => {
                        setTutorialWalkthroughIndex(() => -1);
                      }}
                    >
                      {({ pressed }) => (
                        <Text
                          style={{
                            // textAlign: "center",
                            ...theme.fontMedium,
                            fontSize: 16,
                            textDecorationColor: pressed ? colorTheme.buttonColor : colorTheme.headerTextColor,
                            textDecorationLine: "underline",
                            textDecorationStyle: "solid",
                            color: pressed ? colorTheme.buttonColor : colorTheme.headerTextColor,
                          }}
                        >
                          Close
                        </Text>
                      )}
                    </Pressable>


                    <Pressable
                      style={{
                        padding: 5,
                      }}
                      hitSlop={15}
                      onPress={() => {
                        setTutorialWalkthroughIndex((prev) => prev + 1);
                      }}
                    >
                      {({ pressed }) => (
                        <Text
                          style={{
                            ...theme.fontMedium,
                            fontSize: 16,
                            textDecorationColor: pressed ? colorTheme.buttonColor : colorTheme.headerTextColor,
                            textDecorationLine: "underline",
                            textDecorationStyle: "solid",
                            color: pressed ? colorTheme.buttonColor : colorTheme.headerTextColor,
                          }}
                        >
                          Next
                        </Text>
                      )}
                    </Pressable>
                  </View>
                </View>
              }
              closeOnBackgroundInteraction={false}
              closeOnContentInteraction={false}
              closeOnChildInteraction={false}
              onClose={() => setTutorialWalkthroughIndex(-1)}
              placement="bottom"
              backgroundColor="transparent"
              childContentSpacing={159}
            >
              <View
                style={{
                  position: "absolute",
                  borderRadius: 20,
                  backgroundColor: tutorialWalkthroughIndex === 0 ? `${colorTheme.headerTextColor}22` : "transparent",
                  width: 100,
                  left: 70,
                  top: 0,
                  height: 153,
                  zIndex: tutorialWalkthroughIndex === 0 ? 1 : -10,
                }}
              />
            </Tooltip>


            <MiataHeadlights
              leftStatus={headlightPosition.left / 100}
              rightStatus={headlightPosition.right / 100}
            />


            <View
              style={{
                position: "absolute",
                right: 10,
                zIndex: 1,
              }}
              onTouchStart={() => setRightActive(!disabledStatus && tutorialWalkthroughIndex === -1)}
              onTouchEnd={() => { setRightActive(false); }}
              onTouchCancel={() => { setRightActive(false); }}
            >
              <VerticalSlider
                value={leftRightSwapped ? headlightPosition["right"] : headlightPosition["left"]}
                max={99}
                min={1}
                step={coarseAdjust ? 15 : 1}
                ballIndicatorColor="orange"
                height={155}
                width={180}
                onChange={(value) => dispatchHeadlightPosition({ side: leftRightSwapped ? "right" : "left", percentage: value })}
                borderRadius={0}
                disabled={disabledStatus || tutorialWalkthroughIndex !== -1}
                maximumTrackTintColor="#00000000"
                minimumTrackTintColor="#00000000"
                shadowProps={{
                  shadowColor: "#00000000"
                }}
              />
            </View>

            <View
              style={{
                position: "absolute",
                right: 20,
                top: 0,
                zIndex: 2,
                height: "100%",
                width: 50,
                alignItems: "center",
                justifyContent: "space-between",
                flexDirection: "column",
              }}
            >
              <Animated.View
                style={up}
              >
                <Pressable
                  style={{
                    zIndex: 20,
                  }}
                  hitSlop={10}
                  disabled={disabledStatus || tutorialWalkthroughIndex !== -1}
                  onPress={() =>
                    dispatchHeadlightPosition({
                      side: leftRightSwapped ? "right" : "left",
                      percentage: (
                        (leftRightSwapped ? headlightPosition.right : headlightPosition.left) + (coarseAdjust ? 15 : 1) > 99)
                        ? 99
                        : (leftRightSwapped ? headlightPosition.right : headlightPosition.left) + (coarseAdjust ? 15 : 1),
                    })
                  }
                >
                  {
                    ({ pressed }) => (
                      <MaterialDesignIcons
                        size={(rightActive) ? 35 : 30}
                        color={disabledStatus ? colorTheme.disabledButtonColor : (pressed && tutorialWalkthroughIndex === -1) ? colorTheme.buttonColor : colorTheme.headerTextColor}
                        name="chevron-triple-up"
                      />
                    )
                  }
                </Pressable>
              </Animated.View>

              <Text
                style={{
                  color: disabledStatus ? colorTheme.disabledButtonColor : colorTheme.headerTextColor,
                  ...theme.fontBold,
                  fontSize: (rightActive) ? 16 : 14,
                  textShadowColor: rightActive ? colorTheme.disabledButtonColor : `#00000000`,
                  textShadowOffset: { height: 2, width: 2 },
                  textShadowRadius: 3,
                }}
              >
                {leftRightSwapped ? headlightPosition.right : headlightPosition.left}%
              </Text>
              <Animated.View
                style={down}
              >

                <Pressable
                  hitSlop={10}
                  disabled={disabledStatus || tutorialWalkthroughIndex !== -1}
                  onPress={() =>
                    dispatchHeadlightPosition({
                      side: leftRightSwapped ? "right" : "left",
                      percentage: (
                        (leftRightSwapped ? headlightPosition.right : headlightPosition.left) - (coarseAdjust ? 15 : 1) < 1)
                        ? 1
                        : (leftRightSwapped ? headlightPosition.right : headlightPosition.left) - (coarseAdjust ? 15 : 1),
                    })
                  }
                >
                  {
                    ({ pressed }) => (
                      <MaterialDesignIcons
                        size={(rightActive) ? 35 : 30}
                        color={disabledStatus ? colorTheme.disabledButtonColor : (pressed && tutorialWalkthroughIndex === -1) ? colorTheme.buttonColor : colorTheme.headerTextColor}
                        name="chevron-triple-down" />
                    )
                  }
                </Pressable>
              </Animated.View>

            </View>

          </View>


          {/* Tutorial Third Item: Describes Coarse Adjust usage */}

          <Tooltip
            isVisible={tutorialWalkthroughIndex === 2}
            contentStyle={[theme.tooltipContainer, {
              maxWidth: 210,
              width: "500%",
              height: "auto",
              zIndex: 200,
              boxShadow: [{
                offsetX: 2,
                offsetY: 2,
                blurRadius: 5,
                color: colorTheme.backgroundPrimaryColor,
              }]
            }]}

            content={
              <View>
                <Text
                  style={theme.tooltipContainerText}
                >
                  Coarse Adjustment adjusts position by 15% per step when enabled, and 1% per step when disabled.
                </Text>

                <View
                  style={{
                    width: "100%",
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    paddingBottom: 4,
                    columnGap: 15,
                  }}
                >
                  <Pressable
                    style={{
                      padding: 5,
                    }}
                    hitSlop={15}
                    onPressOut={(ev) => {
                      setTutorialWalkthroughIndex((prev) => prev - 1);
                    }}
                  >
                    {({ pressed }) => (
                      <Text
                        style={{
                          // textAlign: "center",
                          ...theme.fontMedium,
                          fontSize: 16,
                          textDecorationColor: pressed ? colorTheme.buttonColor : colorTheme.headerTextColor,
                          textDecorationLine: "underline",
                          textDecorationStyle: "solid",
                          color: pressed ? colorTheme.buttonColor : colorTheme.headerTextColor,
                        }}
                      >
                        Back
                      </Text>
                    )}
                  </Pressable>


                  <Pressable
                    style={{
                      padding: 5,
                    }}
                    hitSlop={15}
                    onPress={() => {
                      setTutorialWalkthroughIndex((prev) => -1);
                    }}
                  >
                    {({ pressed }) => (
                      <Text
                        style={{
                          ...theme.fontMedium,
                          fontSize: 16,
                          textDecorationColor: pressed ? colorTheme.buttonColor : colorTheme.headerTextColor,
                          textDecorationLine: "underline",
                          textDecorationStyle: "solid",
                          color: pressed ? colorTheme.buttonColor : colorTheme.headerTextColor,
                        }}
                      >
                        Done
                      </Text>
                    )}
                  </Pressable>
                </View>
              </View>
            }
            placement="bottom"
            closeOnBackgroundInteraction={false}
            closeOnContentInteraction={false}
            closeOnChildInteraction={false}
            onClose={() => setTutorialWalkthroughIndex(-1)}
            backgroundColor="transparent"
            parentWrapperStyle={{ width: "100%", alignItems: "center", justifyContent: "center" }}
          >
            <View
              style={{
                width: "50%",
                alignItems: "center",
                marginBottom: 10,
              }}
            >
              <ThemeHost matchContents>
                <Checkbox
                  label="Coarse Adjust"
                  value={coarseAdjust}
                  onValueChange={setCoarseAdjust}
                  disabled={disabledStatus || tutorialWalkthroughIndex !== -1}
                />
              </ThemeHost>
            </View>
          </Tooltip>
        </View>
      </View>

      <View style={{ flex: 1, pointerEvents: tutorialWalkthroughIndex !== -1 ? "none" : "auto" }}>
        <ThemeHost style={{ flex: 1 }}>
          <FieldGroup
            style={{ backgroundColor: colorTheme.backgroundPrimaryColor }}
            modifiers={[scrollContentBackground("hidden")]}
          >
            <FieldGroup.Section>
              <FieldGroup.SectionHeader>
                <RNHostView matchContents>
                  <TooltipHeader
                    tooltipContent={
                      <>
                        <Text style={theme.tooltipContainerText}>
                          Quick presets for each headlight side when{"\n"}Sleepy Eye Mode is active.{"\n"}
                          High = 75%{"\n"}
                          Middle = 50%{"\n"}
                          Low = 25%
                        </Text>
                      </>
                    }
                    tooltipTitle="Quick Presets"
                  />
                </RNHostView>
              </FieldGroup.SectionHeader>

              {
                (["left_preset", "right_preset"] as const).map((preset) => {
                  const targetSide = preset === "left_preset" ? (leftRightSwapped ? "left" : "right") : (leftRightSwapped ? "right" : "left");
                  return (
                    <Column key={preset} spacing={8} modifiers={[listRowBackground(colorTheme.backgroundSecondaryColor)]}>
                      <NativeText>{preset === "left_preset" ? "Left Headlight" : "Right Headlight"}</NativeText>
                      <SegmentedControl
                        options={QUICK_PRESETS.map((quickButton) => quickButton.type)}
                        selected={QUICK_PRESETS.find((quickButton) => quickButton.value === headlightPosition[targetSide])?.type}
                        disabled={disabledStatus || tutorialWalkthroughIndex !== -1}
                        onSelect={(type) => { dispatchHeadlightPosition({ side: targetSide, percentage: QUICK_PRESETS.find((quickButton) => quickButton.type === type)!.value }); }}
                      />
                    </Column>
                  );
                })
              }
            </FieldGroup.Section>

            {/* room for the toolbar */}
            <FieldGroup.Section>
              <FieldGroup.SectionFooter>
                <Spacer size={80} />
              </FieldGroup.SectionFooter>
            </FieldGroup.Section>
          </FieldGroup>
        </ThemeHost>
      </View>


      <SettingsToolbar
        disabled={disabledStatus}
        reset={() => {
          setSleepyEyeValues(50, 50).then(() => {
            Toast.show({
              type: "success",
              visibilityTime: 3000,
              text1: "Success",
              text2: `Successfully reset module sleepy positions to L:${headlightPosition.left}% R:${headlightPosition.right}%`,
            });
          }).catch(() => {
            Toast.show({
              type: "error",
              visibilityTime: 5000,
              text1: "Error Updating",
              text2: "Unable to update sleepy eye positions at this time, please try again.",
            });
          });

          dispatchHeadlightPosition({ side: "left", percentage: 50 });
          dispatchHeadlightPosition({ side: "right", percentage: 50 });
        }}
        save={() => {
          setSleepyEyeValues(headlightPosition.left, headlightPosition.right).then(() => {
            Toast.show({
              type: "success",
              visibilityTime: 3000,
              text1: "Success",
              text2: `Successfully updated module sleepy positions to L:${headlightPosition.left}% R:${headlightPosition.right}%`,
            });
          }).catch(() => {
            Toast.show({
              type: "error",
              visibilityTime: 5000,
              text1: "Error Updating",
              text2: "Unable to update sleepy eye positions at this time, please try again.",
            });
          })
        }}
        resetText="Reset Value"
        saveText="Save Value"
      />

    </View>
  )

}
