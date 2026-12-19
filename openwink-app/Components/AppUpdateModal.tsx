import { useCallback, useEffect, useState } from "react";
import { Linking, Platform } from "react-native";
import IonIcons from "@expo/vector-icons/Ionicons";
import Toast from "react-native-toast-message";
import { BottomSheet, Column, Host, RNHostView, Row, Text } from "@expo/ui";
import { BasicAlertDialog, Button as ComposeButton, CircularProgressIndicator, FilledTonalButton } from "@expo/ui/jetpack-compose";
import { fillMaxWidth, size } from "@expo/ui/jetpack-compose/modifiers";
import { Button, HStack, Image, ProgressView, ScrollView, Spacer, Text as SwiftText, VStack } from "@expo/ui/swift-ui";
import { buttonBorderShape, buttonStyle, contentShape, controlSize, font, foregroundStyle, frame, interactiveDismissDisabled, multilineTextAlignment, padding, shapes } from "@expo/ui/swift-ui/modifiers";

import { useColorTheme } from "../hooks/useColorTheme";
import { useBleMonitor } from "../Providers/BleMonitorProvider";
import { useBleConnection } from "../Providers/BleConnectionProvider";
import { ERROR_TYPE, UPDATE_STATUS } from "../hooks/useUpdateManager";
import { AppUpdateInfo } from "../helper/Handlers/App";
import { ANDROID_STORE_URL, IOS_STORE_URL } from "../helper/Constants";
import { DeviceMACStore, FirmwareStore } from "../Storage";
import { compareVersions, getDevicePasskey, getRunningAppVersion } from "../helper/Functions";

enum ModalState {
  DESCRIPTION,
  UPDATE,
  ERROR_FIRMWARE_VERSION,
}

interface IAppUpdateModal {
  visible: boolean;
  updateInfo: AppUpdateInfo | null;
  updateStatus: UPDATE_STATUS;
  error: ERROR_TYPE;
  startUpdate: () => Promise<boolean>;
  onRequestModuleUpdate?: () => void;
  close: (showToast: boolean) => void;
}

export function AppUpdateModal({
  visible,
  updateInfo,
  updateStatus,
  error,
  startUpdate,
  onRequestModuleUpdate,
  close,
}: IAppUpdateModal) {
  const { colorTheme, themeName } = useColorTheme();
  const { firmwareVersion } = useBleMonitor();
  const { mac } = useBleConnection();

  const [modalState, setModalState] = useState(ModalState.DESCRIPTION);

  const currentAppVersion = getRunningAppVersion();
  const hasPairedModule = mac || DeviceMACStore.getStoredMAC() || getDevicePasskey() !== "Not Paired"
  const knownFirmwareVersion =
    firmwareVersion || FirmwareStore.getFirmwareVersion();

  const __startUpdate = useCallback(async () => {
    if (!updateInfo) return;

    if (
      hasPairedModule &&
      updateInfo.minFirmwareVersion &&
      (!knownFirmwareVersion ||
        compareVersions(updateInfo.minFirmwareVersion, knownFirmwareVersion) > 0)
    ) {
      setModalState(ModalState.ERROR_FIRMWARE_VERSION);
      return;
    }

    if (updateInfo.requiresStoreUpdate) {
      const storeUrl =
        Platform.OS === "ios"
          ? updateInfo.iosStoreUrl || IOS_STORE_URL
          : updateInfo.androidStoreUrl || ANDROID_STORE_URL;
      await Linking.openURL(storeUrl);
      close(false);
      return;
    }

    setModalState(ModalState.UPDATE);
    startUpdate();
  }, [updateInfo, hasPairedModule, knownFirmwareVersion, startUpdate, close]);

  useEffect(() => {
    if (modalState === ModalState.UPDATE && error !== ERROR_TYPE.ERR_NONE) {
      setModalState(ModalState.DESCRIPTION);
    }
  }, [modalState, error]);

  useEffect(() => {
    if (visible) {
      setModalState(ModalState.DESCRIPTION);
      Toast.hide();
    }
  }, [visible]);

  const __requestClose = () => {
    if (
      modalState === ModalState.UPDATE ||
      updateStatus === UPDATE_STATUS.INSTALLING
    )
      return;
    close(true);
  };

  const busy = modalState === ModalState.UPDATE || updateStatus === UPDATE_STATUS.INSTALLING;

  // ios uses the system text styles, compose the m3 type scale
  const title = (text: string) => Platform.OS === "android" ?
    <Text textStyle={{ color: colorTheme.headerTextColor, fontSize: 24 }}>{text}</Text>
    : <SwiftText modifiers={[font({ textStyle: "title2", weight: "bold" }), foregroundStyle(colorTheme.headerTextColor)]}>{text}</SwiftText>;

  const secondary = (text: string) => Platform.OS === "android" ?
    <Text textStyle={{ color: `${colorTheme.textColor}B3`, fontSize: 14 }}>{text}</Text>
    : <SwiftText modifiers={[font({ textStyle: "subheadline" }), foregroundStyle({ type: "hierarchical", style: "secondary" })]}>{text}</SwiftText>;

  const body = (text: string) => Platform.OS === "android" ?
    <Text textStyle={{ color: colorTheme.textColor, fontSize: 14 }} numberOfLines={10}>{text}</Text>
    : <SwiftText modifiers={[font({ textStyle: "body" }), foregroundStyle(colorTheme.textColor), multilineTextAlignment("leading"), frame({ maxWidth: Infinity, alignment: "leading" })]}>{text}</SwiftText>;

  const header = (text: string, sub: string, onClose: (() => void) | null) => Platform.OS === "android" ?
    <Column spacing={8} style={{ width: "100%" }}>
      {title(text)}
      {secondary(sub)}
    </Column>
    : <HStack alignment="top">
      <VStack alignment="leading" spacing={4}>
        <Image systemName="arrow.down.app.fill" size={40} color={colorTheme.headerTextColor} />
        {title(text)}
        {secondary(sub)}
      </VStack>
      <Spacer />
      {
        onClose !== null &&
        <Button role="close" onPress={onClose} modifiers={[buttonStyle("glass"), buttonBorderShape("circle")]} />
      }
    </HStack>;

  const scroll = (children: React.ReactNode) => Platform.OS === "android" ?
    <Column spacing={12} style={{ width: "100%" }}>{children}</Column>
    : <ScrollView>
      <VStack alignment="leading" spacing={12}>{children}</VStack>
    </ScrollView>;

  // compose takes the button colours from the theme, ios keeps glass
  const actions = (primary: string | null, onPrimary: () => void, onNotNow: () => void) => Platform.OS === "android" ?
    <Column spacing={8} style={{ width: "100%" }}>
      {
        primary !== null &&
        <ComposeButton
          modifiers={[fillMaxWidth()]}
          onClick={onPrimary}
          colors={{ containerColor: colorTheme.buttonColor, contentColor: colorTheme.buttonTextColor }}
        >
          <Text>{primary}</Text>
        </ComposeButton>
      }
      <FilledTonalButton
        modifiers={[fillMaxWidth()]}
        onClick={onNotNow}
        colors={{ containerColor: colorTheme.backgroundPrimaryColor, contentColor: colorTheme.headerTextColor }}
      >
        <Text>Not Now</Text>
      </FilledTonalButton>
    </Column>
    : <VStack spacing={8}>
      {
        primary !== null &&
        <Button modifiers={[buttonStyle("glassProminent"), controlSize("large")]} onPress={onPrimary}>
          <SwiftText modifiers={[font({ textStyle: "headline" }), foregroundStyle(colorTheme.buttonTextColor), frame({ maxWidth: Infinity })]}>{primary}</SwiftText>
        </Button>
      }
      <Button modifiers={[buttonStyle("plain")]} onPress={onNotNow}>
        <SwiftText modifiers={[foregroundStyle(colorTheme.headerTextColor), frame({ maxWidth: Infinity }), padding({ vertical: 12 }), contentShape(shapes.rectangle())]}>Not Now</SwiftText>
      </Button>
    </VStack>;

  const warning = (text: string) => Platform.OS === "android" ?
    <Row spacing={5} alignment="center">
      <RNHostView matchContents>
        <IonIcons
          name="warning-outline"
          color={colorTheme.warning}
          size={15}
        />
      </RNHostView>
      <Text textStyle={{ color: colorTheme.warning, fontSize: 12 }}>
        {text}
      </Text>
    </Row>
    : <HStack spacing={6}>
      <Image systemName="exclamationmark.triangle.fill" size={13} color={colorTheme.warning} />
      <SwiftText modifiers={[font({ textStyle: "footnote" }), foregroundStyle(colorTheme.warning)]}>{text}</SwiftText>
    </HStack>;

  const content = updateInfo !== null && (
    <Column spacing={Platform.OS === "android" ? 16 : 20} style={{ width: "100%" }}>
      {
        modalState === ModalState.DESCRIPTION ? (
          <>
            {header("Update OpenWink App", `Update v${updateInfo.version}`, () => close(true))}

            {scroll(body(updateInfo.description))}

            {
              actions(
                updateInfo.requiresStoreUpdate
                  ? Platform.OS === "ios"
                    ? "Open App Store"
                    : "Open Play Store"
                  : "Install Update",
                __startUpdate,
                () => close(true),
              )
            }
          </>
        ) : modalState === ModalState.ERROR_FIRMWARE_VERSION ? (
          <>
            {header("Module Firmware Out of Date", `Upgrading OpenWink App\nv${currentAppVersion} → v${updateInfo.version}`, () => close(false))}

            {
              scroll(body(`Module firmware v${updateInfo.minFirmwareVersion} is required before proceeding with this app update.${knownFirmwareVersion
                ? ` (Current: v${knownFirmwareVersion})`
                : " Please connect to your module and update its firmware first."}`))
            }

            {
              actions(
                onRequestModuleUpdate ? "Update Module" : null,
                () => {
                  close(false);
                  onRequestModuleUpdate?.();
                },
                () => close(false),
              )
            }
          </>
        ) : (
          <>
            {header("Installing App Update...", `v${currentAppVersion} → v${updateInfo.version}`, null)}

            {
              Platform.OS === "android" ?
                <CircularProgressIndicator color={colorTheme.buttonColor} strokeWidth={3} modifiers={[size(24, 24)]} />
                : <ProgressView />
            }

            {scroll(body(updateInfo.description))}

            {warning("The app will automatically restart once the update finishes.")}
          </>
        )
      }
    </Column>
  );

  return (
    <Host
      style={{ position: "absolute" }}
      colorScheme={themeName === "crystalWhite" ? "light" : "dark"}
      seedColor={colorTheme.buttonColor}
    >
      {
        Platform.OS === "android" ?
          visible &&
          <BasicAlertDialog
            onDismissRequest={__requestClose}
            properties={{ dismissOnBackPress: !busy, dismissOnClickOutside: !busy }}
          >
            <Column style={{ backgroundColor: colorTheme.backgroundSecondaryColor, borderRadius: 28, padding: 24 }}>
              {content}
            </Column>
          </BasicAlertDialog>
          : <BottomSheet
            isPresented={visible}
            onDismiss={() => visible && __requestClose()}
            snapPoints={["half", "full"]}
            contentPadding={0}
            modifiers={[interactiveDismissDisabled(busy)]}
          >
            <Column style={{ paddingTop: 20, paddingBottom: 20, paddingHorizontal: 20 }}>
              {content}
            </Column>
          </BottomSheet>
      }
    </Host>
  );
}
