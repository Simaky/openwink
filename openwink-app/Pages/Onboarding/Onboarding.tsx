import { Modal, Platform, ScrollView, ScrollViewInstance, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColorTheme } from "../../hooks/useColorTheme";
import { Component, useEffect, useReducer, useRef, useState } from "react";
import IonIcons from "@expo/vector-icons/Ionicons";
import { ONBOARDING_SCREENS } from "./Screens";
import { MilestoneProgressBar } from "../../Components/MilestoneProgressBar";
import { Button, Host, RNHostView, Row, Spacer, Text } from "@expo/ui";
import { FilledIconButton, TextButton } from "@expo/ui/jetpack-compose";
import { fillMaxWidth, size } from "@expo/ui/jetpack-compose/modifiers";
import { buttonStyle, controlSize, font, foregroundStyle } from "@expo/ui/swift-ui/modifiers";

interface IOnboarding {
  visible: boolean;
  completeOnboarding: () => void;
}

enum PageUpdateType {
  NEXT_PAGE,
  PREV_PAGE,
  SET_PAGE,
}
interface PageUpdateState {
  index: number;
}

export function Onboarding({
  visible,
  completeOnboarding
}: IOnboarding) {
  const { colorTheme, themeName } = useColorTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const pagerRef = useRef<ScrollViewInstance>(null);

  function screenReducer(state: PageUpdateState, action: { type: PageUpdateType, payload?: number }) {
    if (action.type === PageUpdateType.NEXT_PAGE) {
      if (state.index >= ONBOARDING_SCREENS.length - 1)
        return { index: ONBOARDING_SCREENS.length - 1 };
      else
        return { index: state.index + 1 };
    } else if (action.type === PageUpdateType.PREV_PAGE) {
      if (state.index <= 0)
        return { index: 0 };
      else
        return { index: state.index - 1 };
    } else {
      const targetIndex = action.payload ?? 0;
      return { index: Math.max(0, Math.min(ONBOARDING_SCREENS.length - 1, targetIndex)) };
    }
  }

  const [state, dispatchPageUpdate] = useReducer(screenReducer, { index: 0 });


  useEffect(() => {
    if (Platform.OS === "ios") pagerRef.current?.scrollTo({ x: state.index * width });
  }, [state.index]);

  const CurrentScreen = ONBOARDING_SCREENS[state.index] ?? ONBOARDING_SCREENS[0];

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
    >
      <View style={{
        width: "100%",
        flex: 1,
        backgroundColor: colorTheme.backgroundPrimaryColor,
        paddingHorizontal: 15,
        paddingTop: 20 + insets.top,
        paddingBottom: 20 + insets.bottom,
      }}>


        <MilestoneProgressBar
          barHeight={4}
          currentColor={colorTheme.headerTextColor}
          incompleteColor={`${colorTheme.headerTextColor}50`}
          currentIndex={state.index}
          itemCount={ONBOARDING_SCREENS.length}
          indexPressed={(index) => dispatchPageUpdate({ type: PageUpdateType.SET_PAGE, payload: index })}
        />

        {
          Platform.OS === "ios" ?
            <ScrollView
              ref={pagerRef}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              style={{ flex: 1, marginHorizontal: -15 }}
              onMomentumScrollEnd={(ev) => dispatchPageUpdate({ type: PageUpdateType.SET_PAGE, payload: Math.round(ev.nativeEvent.contentOffset.x / width) })}
            >
              {
                ONBOARDING_SCREENS.map((Screen, i) => (
                  <ScrollView
                    key={i}
                    style={{ width, paddingHorizontal: 15 }}
                    contentContainerStyle={{ flexGrow: 1 }}
                    showsVerticalScrollIndicator={false}
                  >
                    <Screen />
                  </ScrollView>
                ))
              }
            </ScrollView>
            : <ScrollView
              key={state.index}
              style={{ width: "100%", flex: 1 }}
              contentContainerStyle={{ flexGrow: 1 }}
              showsVerticalScrollIndicator={false}
            >
              <CurrentScreen />
            </ScrollView>
        }

        <Host
          matchContents={{ vertical: true }}
          colorScheme={themeName === "crystalWhite" ? "light" : "dark"}
          seedColor={colorTheme.buttonColor}
          style={{ marginHorizontal: 10 }}
        >
          <Row alignment="center" modifiers={Platform.OS === "android" ? [fillMaxWidth()] : undefined}>
            {
              Platform.OS === "android" ?
                <>
                  {
                    state.index !== ONBOARDING_SCREENS.length - 1 &&
                    <TextButton onClick={() => completeOnboarding()} colors={{ contentColor: colorTheme.headerTextColor }}>
                      <Text>Skip</Text>
                    </TextButton>
                  }
                  <Spacer flexible />
                  <FilledIconButton
                    modifiers={[size(56, 56)]}
                    colors={{ containerColor: colorTheme.buttonColor, contentColor: colorTheme.buttonTextColor }}
                    onClick={() => {
                      if (state.index === ONBOARDING_SCREENS.length - 1)
                        completeOnboarding();
                      else
                        dispatchPageUpdate({ type: PageUpdateType.NEXT_PAGE });
                    }}
                  >
                    <RNHostView matchContents>
                      <IonIcons name={state.index === ONBOARDING_SCREENS.length - 1 ? "checkmark-done-outline" : "arrow-forward-outline"} color={colorTheme.buttonTextColor} size={28} />
                    </RNHostView>
                  </FilledIconButton>
                </>
                : <>
                  {
                    state.index !== ONBOARDING_SCREENS.length - 1 &&
                    <Button variant="text" onPress={() => completeOnboarding()}>
                      <Text>Skip</Text>
                    </Button>
                  }
                  <Spacer flexible />
                  <Button
                    modifiers={[buttonStyle("glassProminent"), controlSize("large")]}
                    onPress={() => {
                      if (state.index === ONBOARDING_SCREENS.length - 1)
                        completeOnboarding();
                      else
                        dispatchPageUpdate({ type: PageUpdateType.NEXT_PAGE });
                    }}
                  >
                    <Text modifiers={[font({ textStyle: "headline" }), foregroundStyle(colorTheme.buttonTextColor)]}>{state.index === ONBOARDING_SCREENS.length - 1 ? "Get Started" : "Continue"}</Text>
                  </Button>
                </>
            }
          </Row>
        </Host>


      </View>
    </Modal>
  );
}