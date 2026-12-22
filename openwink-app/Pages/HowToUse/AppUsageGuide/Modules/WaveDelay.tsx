import { Image, Platform, Text, View } from "react-native";
import { AccordionDropdown } from "../../../../Components";
import { useColorTheme } from "../../../../hooks/useColorTheme";

export function WaveDelay() {
  const { colorTheme } = useColorTheme();
  return (
    <AccordionDropdown
      key={"wave"}
      headerText="Wave Delay"
      dropdown={
        <>
          <Text
            style={{
              color: `${colorTheme.headerTextColor}99`,
              width: "100%",
              textAlign: "left",
              fontSize: 15,
            }}
          >
            Wave Delay affects the timing of Left and Right Waves. The delay is a multiplier based on the length of time it takes to move the headlights completely.
          </Text>
          {
            Platform.OS === "android" ?
              <Image
                source={require("../../../../assets/help/android/WaveDelay.png")}
                style={{ width: "100%", height: undefined, aspectRatio: 720 / 638, borderRadius: 16, borderWidth: 1, borderColor: `${colorTheme.textColor}26` }}
              />
              : <Image
                source={require("../../../../assets/help/ios/WaveDelay.png")}
                style={{ width: "100%", minWidth: 240, height: undefined, aspectRatio: 720 / 500, borderRadius: 16, borderWidth: 1, borderColor: `${colorTheme.textColor}26` }}
              />
          }

          <View
            style={{
              width: "100%",
              alignItems: "center",
              justifyContent: "flex-start",
              rowGap: 5,
            }}
          >
            <Text
              style={{
                color: `${colorTheme.headerTextColor}99`,
                width: "90%",
                textAlign: "left",
                fontSize: 13,
              }}
            >
              • Delay of 0% will behave as a "Blink" action.{"\n"}
            </Text>
            <Text
              style={{
                color: `${colorTheme.headerTextColor}99`,
                width: "90%",
                textAlign: "left",
                fontSize: 13,
              }}
            >
              • Delay of 50% will wait until the first headlight has moved halfway before beginning movement.
            </Text>

            <Text
              style={{
                color: `${colorTheme.headerTextColor}99`,
                width: "90%",
                textAlign: "left",
                fontSize: 13,
              }}
            >
              • Delay of 100% will wait until the first headlight has moved completely before beginning movement.
            </Text>
          </View>


          <Text
            style={{
              color: `${colorTheme.headerTextColor}99`,
              width: "100%",
              textAlign: "left",
              fontSize: 15,
            }}
          >
            If a slider is troublesome to use, quick settings can be used with values of Fast, Medium, Slow, and Slowest, being 25%, 50%, 75%, and 100% respectively.
          </Text>
        </>
      }
    />
  )
}