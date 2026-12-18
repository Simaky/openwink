import { Linking, Platform, Text } from "react-native";
import { Column, FieldGroup, Host, ListItem, RNHostView } from "@expo/ui";
import { listRowBackground, scrollContentBackground } from "@expo/ui/swift-ui/modifiers";

import { useColorTheme } from "../../hooks/useColorTheme";
import { PRIVACY_POLICY_URL } from "../../helper/Constants";

const TERMS_SECTIONS: { title: string; body: string; showPrivacyLink?: boolean }[] = [
  {
    title: "1. Acceptance & Changes to Terms",
    body:
      "By downloading, installing, or using the OpenWink mobile application and companion hardware module, you agree to be bound by these Terms of Use. These terms may be modified, amended, or replaced at any time at the sole discretion of the developers or authorized distributors (including via over-the-air application updates). Continued use of the application or hardware module following any changes constitutes your acceptance of the revised terms.",
  },
  {
    title: "2. Vehicle Safety & Responsible Operation",
    body:
      "Never interact with the OpenWink mobile application while operating a motor vehicle. Always ensure that areas around the headlight assemblies are clear of hands, tools, hood props, or obstructions before actuating the headlights. Custom animations, wink/wave sequences, and partial (\"Sleepy Eye\") headlight positions are intended strictly for off-road, parked, or show use. You are solely responsible for ensuring your vehicle's headlights remain fully raised and operational whenever required by law or road/lighting conditions.",
  },
  {
    title: "3. Installation & Firmware Updates",
    body:
      "Proper installation and maintenance of the OpenWink module are the responsibility of the vehicle owner or installer. Do not disconnect vehicle power, close the application, or interrupt power to the module while a firmware update is in progress.",
  },
  {
    title: "4. Privacy & Device Permissions",
    body:
      "OpenWink uses Bluetooth Low Energy (BLE) exclusively to discover, connect to, and communicate locally with your OpenWink hardware module. Network access is used solely to check for and download official application and module firmware updates. OpenWink does not collect, store, transmit, or sell personal information, analytics, or location data.",
    showPrivacyLink: true,
  },
  {
    title: "5. Disclaimer of Warranty & Liability",
    body:
      "The OpenWink application and firmware are provided \"AS IS\" without warranty of any kind, express or implied. In no event shall the authors, developers, contributors, or retail distributors be held liable for any direct, indirect, incidental, or consequential damages, traffic citations, or vehicle/mechanical damage arising out of the installation, use, or misuse of this software or hardware.",
  },
];

export function TermsOfUse() {

  const { colorTheme, themeName } = useColorTheme();
  const linkColor = themeName === "crystalWhite" ? "#1d4ed8" : "#99c3ff";

  const rowBackground = Platform.OS === "ios" ? [listRowBackground(colorTheme.backgroundSecondaryColor)] : undefined;
  // compose rows take the theme colour from a list item, swiftui rows from the modifier
  const controlRow = (control: React.ReactElement) => Platform.OS === "android" ? <ListItem colors={{ containerColor: colorTheme.backgroundSecondaryColor }}>{control}</ListItem> : control;

  return (
    <Host
      style={{ flex: 1 }}
      colorScheme={themeName === "crystalWhite" ? "light" : "dark"}
      seedColor={colorTheme.buttonColor}
    >
      <FieldGroup
        style={{ backgroundColor: colorTheme.backgroundPrimaryColor }}
        modifiers={Platform.OS === "ios" ? [scrollContentBackground("hidden")] : undefined}
      >
        {TERMS_SECTIONS.map((section) => (
          <FieldGroup.Section key={section.title} title={section.title}>
            {controlRow(
              <Column modifiers={rowBackground}>
                <RNHostView matchContents={{ vertical: true }}>
                  <Text
                    style={{
                      color: `${colorTheme.headerTextColor}CC`,
                      fontSize: 15,
                      lineHeight: 22,
                      textAlign: "left",
                      width: "100%",
                      paddingVertical: 4,
                    }}
                  >
                    {section.body}
                    {section.showPrivacyLink ? (
                      <>
                        {" See the "}
                        <Text
                          onPress={() => Linking.openURL(PRIVACY_POLICY_URL)}
                          style={{
                            color: linkColor,
                            textDecorationLine: "underline",
                          }}
                        >
                          Privacy Policy
                        </Text>
                        {" for more info."}
                      </>
                    ) : null}
                  </Text>
                </RNHostView>
              </Column>
            )}
          </FieldGroup.Section>
        ))}
      </FieldGroup>
    </Host>
  );
}