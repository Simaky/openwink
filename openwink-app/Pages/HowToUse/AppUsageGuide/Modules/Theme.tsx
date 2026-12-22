import { Image, Platform, Text } from "react-native";
import { AccordionDropdown } from "../../../../Components";
import { useColorTheme } from "../../../../hooks/useColorTheme";

export function Theme() {
  const { colorTheme } = useColorTheme();
  return (
    <AccordionDropdown
      key={"theme"}
      headerText="App Theme"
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
            Navigate to the Settings page, then press on the button labeled "Application Theme" as shown.
          </Text>

          {
            Platform.OS === "android" ?
              <Image
                source={require("../../../../assets/help/android/AppTheme.png")}
                style={{ width: "100%", height: undefined, aspectRatio: 720 / 106, borderRadius: 16, borderWidth: 1, borderColor: `${colorTheme.textColor}26` }}
              />
              : <Image
                source={require("../../../../assets/help/ios/AppTheme.png")}
                style={{ width: "100%", minWidth: 240, height: undefined, aspectRatio: 720 / 96, borderRadius: 16, borderWidth: 1, borderColor: `${colorTheme.textColor}26` }}
              />
          }

          <Text
            style={{
              color: `${colorTheme.headerTextColor}99`,
              width: "100%",
              textAlign: "left",
              fontSize: 15,
            }}
          >
            This will take you to a page as shown which allows you to choose from six predefined themes, all stemming from the NA Miata color schemes. Crystal White is the app's only light theme, and the rest are variations of the dark theme.
          </Text>

        </>
      }
    />
  )
}