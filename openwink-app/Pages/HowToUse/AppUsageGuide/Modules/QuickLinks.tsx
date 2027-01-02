import { Image, Platform, Text } from "react-native";
import { AccordionDropdown } from "../../../../Components";
import { useColorTheme } from "../../../../hooks/useColorTheme";

export function QuickLinks() {
  const { colorTheme } = useColorTheme();
  return (
    <AccordionDropdown
      key={"quick_links"}
      headerText="Quick Links Customization"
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
            The "Quick Links" section allows you to customize which module settings you would prefer to have displayed on the home screen for ease of access.
          </Text>
          {
            Platform.OS === "android" ?
              <Image
                source={require("../../../../assets/help/android/QuickLinks.png")}
                style={{ width: "100%", height: undefined, aspectRatio: 720 / 960, borderRadius: 16, borderWidth: 1, borderColor: `${colorTheme.textColor}26` }}
              />
              : <Image
                source={require("../../../../assets/help/ios/QuickLinks.png")}
                style={{ width: "100%", minWidth: 240, height: undefined, aspectRatio: 720 / 788, borderRadius: 16, borderWidth: 1, borderColor: `${colorTheme.textColor}26` }}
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
            You are able to choose from up to nine pages. Pressing on the "eye" icon will hide or show the quick link, while the drag bars allow you to change the order the pages are displayed in.
          </Text>

        </>
      }
    />
  )
}