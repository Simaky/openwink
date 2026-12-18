import { useCallback, useEffect, useState } from "react";
import { Linking, Platform } from "react-native";
import IonIcons from "@expo/vector-icons/Ionicons";
import Toast from "react-native-toast-message";
import { BottomSheet, Button, Column, Host, RNHostView, Row, Text } from "@expo/ui";
import { BasicAlertDialog, Button as ComposeButton, CircularProgressIndicator, FilledTonalButton } from "@expo/ui/jetpack-compose";
import { fillMaxWidth, size } from "@expo/ui/jetpack-compose/modifiers";
import { ProgressView } from "@expo/ui/swift-ui";
import { buttonStyle, controlSize, frame, interactiveDismissDisabled } from "@expo/ui/swift-ui/modifiers";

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
  const bodyText = { color: colorTheme.textColor, textAlign: "center" as const };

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
    : <Column spacing={8}>
      {
        primary !== null &&
        <Button modifiers={[buttonStyle("glassProminent"), controlSize("large")]} onPress={onPrimary}>
          <Text modifiers={[frame({ maxWidth: Infinity })]}>{primary}</Text>
        </Button>
      }
      <Button modifiers={[buttonStyle("glass"), controlSize("large")]} onPress={onNotNow}>
        <Text modifiers={[frame({ maxWidth: Infinity })]}>Not Now</Text>
      </Button>
    </Column>;

  const content = updateInfo !== null && (
    <Column spacing={16} alignment="center" style={{ width: "100%" }}>
      {
        modalState === ModalState.DESCRIPTION ? (
          <>
            <Text textStyle={{ color: colorTheme.headerTextColor, fontSize: 20, fontWeight: "700" }}>
              Update OpenWink App
            </Text>

            <Column spacing={6} alignment="center">
              <Text textStyle={{ ...bodyText, fontSize: 16, fontWeight: "500" }}>
                {`Update v${updateInfo.version}`}
              </Text>
              <Text textStyle={{ ...bodyText, fontSize: 14 }} numberOfLines={10}>
                {updateInfo.description}
              </Text>
            </Column>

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
            <Text textStyle={{ color: colorTheme.headerTextColor, fontSize: 20, fontWeight: "700", textAlign: "center" }}>
              Module Firmware Out of Date
            </Text>

            <Text textStyle={{ ...bodyText, fontSize: 16 }}>
              {`Upgrading OpenWink App\nv${currentAppVersion} → v${updateInfo.version}`}
            </Text>

            <Text textStyle={{ ...bodyText, fontSize: 14 }}>
              {`Module firmware v${updateInfo.minFirmwareVersion} is required before proceeding with this app update.${knownFirmwareVersion
                ? ` (Current: v${knownFirmwareVersion})`
                : " Please connect to your module and update its firmware first."}`}
            </Text>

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
            <Row spacing={12} alignment="center">
              <Text textStyle={{ color: colorTheme.textColor, fontSize: 16, fontWeight: "500" }}>
                Installing App Update...
              </Text>
              {
                Platform.OS === "android" ?
                  <CircularProgressIndicator color={colorTheme.buttonColor} strokeWidth={3} modifiers={[size(24, 24)]} />
                  : <ProgressView />
              }
            </Row>

            <Column spacing={4} alignment="center">
              <Text textStyle={{ ...bodyText, fontSize: 14 }}>
                {`v${currentAppVersion} → v${updateInfo.version}`}
              </Text>
              <Text textStyle={{ ...bodyText, fontSize: 14 }}>
                {updateInfo.description}
              </Text>
            </Column>

            <Row spacing={5} alignment="center">
              <RNHostView matchContents>
                <IonIcons
                  name="warning-outline"
                  color={colorTheme.warning}
                  size={15}
                />
              </RNHostView>
              <Text textStyle={{ color: colorTheme.warning, fontSize: 12 }}>
                The app will automatically restart once the update finishes.
              </Text>
            </Row>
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
            modifiers={[interactiveDismissDisabled(busy)]}
          >
            <Column style={{ paddingTop: 16, paddingBottom: 24 }}>
              {content}
            </Column>
          </BottomSheet>
      }
    </Host>
  );
}
