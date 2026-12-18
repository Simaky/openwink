import { Linking, Platform, Pressable } from "react-native";
import { useColorTheme } from "../hooks/useColorTheme";
import { ANDROID_STORE_URL, IOS_STORE_URL } from "../helper/Constants";
import { useBleMonitor } from "../Providers/BleMonitorProvider";
import { useCallback, useEffect, useState } from "react";
import IonIcons from "@expo/vector-icons/Ionicons";
import { ERROR_TYPE, UPDATE_STATUS, UpdateData, useUpdateManager } from "../hooks/useUpdateManager";
import { OTA } from "../helper/Handlers/OTA";
import { useBleConnection } from "../Providers/BleConnectionProvider";
import { AutoConnectStore } from "../Storage";
import { compareVersions, getRunningAppVersion, sleep } from "../helper/Functions";
import { useFocusEffect } from "@react-navigation/native";
import Toast from "react-native-toast-message";
import { BottomSheet, Button, Column, Host, RNHostView, Row, Text } from "@expo/ui";
import { BasicAlertDialog, Button as ComposeButton, CircularProgressIndicator, FilledTonalButton, LinearProgressIndicator } from "@expo/ui/jetpack-compose";
import { fillMaxWidth, size } from "@expo/ui/jetpack-compose/modifiers";
import { ProgressView } from "@expo/ui/swift-ui";
import { buttonStyle, controlSize, frame, interactiveDismissDisabled } from "@expo/ui/swift-ui/modifiers";

enum ModalState {
  DESCRIPTION,
  UPDATE,
  WAITING,
  ERROR_APP_VERSION,
}

interface IModuleUpdateModal {
  visible: boolean;
  updateInfo: UpdateData[] | null,
  onRequestAppUpdate?: () => void;
  close: (showToast: boolean) => void;
}

export function ModuleUpdateModal({
  visible,
  updateInfo,
  onRequestAppUpdate,
  close,
}: IModuleUpdateModal) {


  const { colorTheme, themeName } = useColorTheme();
  const { updateProgress, updatingStatus, firmwareVersion } = useBleMonitor();
  const { isConnected, isConnecting, isScanning, scanForModule, disconnect } = useBleConnection();
  const { startUpdate, updateStatus, error } = useUpdateManager();

  const [modalState, setModalState] = useState(ModalState.DESCRIPTION);
  const [displayIndex, setDisplayIndex] = useState(0);
  const [updateData, setUpdateData] = useState(updateInfo as UpdateData[] | null);
  const [waitingForDisconnect, setWaitingForDisconnect] = useState(false);

  const updateSizeKB = updateData !== null && updateData.length > 0 ? updateData[displayIndex].size / 1000 : 0;
  const version = updateData !== null && updateData.length > 0 ? updateData[displayIndex].version : "";
  const description = updateData !== null && updateData.length > 0 ? updateData[displayIndex].description : "";

  useEffect(() => {
    setUpdateData(updateInfo);
  }, [visible, updateInfo]);

  const totalUpdateCount = updateData?.length ?? 0;

  const __startUpdate = useCallback(
    (index: number) => {
      if (updateData === null) return;

      // if the target app version is "larger" than the current version, then the current
      // app is out of date for the firmware update
      setDisplayIndex(index);

      if (compareVersions(updateData![index].app_version, getRunningAppVersion()) > 0)
        return setModalState(ModalState.ERROR_APP_VERSION);

      setModalState(ModalState.UPDATE);
      startUpdate(updateData![index].version);
    }, [updateData, startUpdate]
  );


  useEffect(() => {
    (async () => {
      // if update status updates to "up to date"
      // check to see where we are in the update queue
      if (updateStatus === UPDATE_STATUS.UP_TO_DATE) {

        // Updates not finished
        if (totalUpdateCount > 1 && displayIndex < (totalUpdateCount - 1)) {
          setWaitingForDisconnect(true);
          setModalState(ModalState.WAITING);
        } else {
          // Updates finished
          setDisplayIndex(0);
          setModalState(ModalState.DESCRIPTION);
          OTA.reset();
          close(false);
        }
      }
    })();
  }, [updateStatus, displayIndex, totalUpdateCount, close]);


  useEffect(() => {
    if (modalState === ModalState.WAITING) {
      if (!isConnected) {
        setWaitingForDisconnect(false);
      } else if (!waitingForDisconnect && isConnected) {
        __startUpdate(displayIndex + 1);
      }
    }
  }, [modalState, isConnected, waitingForDisconnect, displayIndex, __startUpdate]);

  useEffect(() => {
    if (modalState === ModalState.UPDATE && error !== ERROR_TYPE.ERR_NONE) {
      setModalState(ModalState.DESCRIPTION);
    }
  }, [modalState, error]);


  const __requestClose = () => {
    if (modalState === ModalState.UPDATE || modalState === ModalState.WAITING) return;
    close(true);
  }

  useEffect(() => {
    if (visible) {
      setModalState(ModalState.DESCRIPTION);
      Toast.hide();
    }
  }, [visible]);

  const busy = modalState === ModalState.UPDATE || modalState === ModalState.WAITING;
  const bodyText = { color: colorTheme.textColor, textAlign: "center" as const };

  const updateApp = async () => {
    if (onRequestAppUpdate) {
      close(false);
      onRequestAppUpdate();
      return;
    }
    await Linking.openURL(
      Platform.OS === "ios" ? IOS_STORE_URL : ANDROID_STORE_URL
    );
    close(false);
  }

  // compose takes the button colours from the theme, ios keeps glass
  const actions = (primary: string, onPrimary: () => void, notNow: boolean) => Platform.OS === "android" ?
    <Column spacing={8} style={{ width: "100%" }}>
      <ComposeButton
        modifiers={[fillMaxWidth()]}
        onClick={onPrimary}
        colors={{ containerColor: colorTheme.buttonColor, contentColor: colorTheme.buttonTextColor }}
      >
        <Text>{primary}</Text>
      </ComposeButton>
      {
        notNow &&
        <FilledTonalButton
          modifiers={[fillMaxWidth()]}
          onClick={() => close(true)}
          colors={{ containerColor: colorTheme.backgroundPrimaryColor, contentColor: colorTheme.headerTextColor }}
        >
          <Text>Not Now</Text>
        </FilledTonalButton>
      }
    </Column>
    : <Column spacing={8}>
      <Button modifiers={[buttonStyle("glassProminent"), controlSize("large")]} onPress={onPrimary}>
        <Text modifiers={[frame({ maxWidth: Infinity })]}>{primary}</Text>
      </Button>
      {
        notNow &&
        <Button modifiers={[buttonStyle("glass"), controlSize("large")]} onPress={() => close(true)}>
          <Text modifiers={[frame({ maxWidth: Infinity })]}>Not Now</Text>
        </Button>
      }
    </Column>;

  const chevron = (name: string, disabled: boolean, onPress: () => void) => (
    <RNHostView matchContents>
      <Pressable hitSlop={10} onPress={onPress} disabled={disabled}>
        {
          ({ pressed }) => (
            <IonIcons
              name={name as any}
              size={24}
              color={
                disabled ?
                  colorTheme.disabledButtonColor :
                  pressed ?
                    colorTheme.buttonColor :
                    colorTheme.textColor} />
          )
        }
      </Pressable>
    </RNHostView>
  );

  const warning = (text: string) => (
    <Row spacing={5} alignment="center">
      <RNHostView matchContents>
        <IonIcons name="warning-outline" color={colorTheme.warning} size={15} />
      </RNHostView>
      <Text textStyle={{ color: colorTheme.warning, fontSize: 12 }}>{text}</Text>
    </Row>
  );

  const spinner = Platform.OS === "android" ?
    <CircularProgressIndicator color={colorTheme.buttonColor} strokeWidth={3} modifiers={[size(24, 24)]} />
    : <ProgressView />;

  const content = updateData !== null && (
    <Column spacing={16} alignment="center" style={{ width: "100%" }}>
      {
        modalState === ModalState.DESCRIPTION ? (
          <>
            <Text textStyle={{ color: colorTheme.headerTextColor, fontSize: 20, fontWeight: "700" }}>
              Update Module Firmware
            </Text>

            <Row spacing={8} alignment="center">
              {totalUpdateCount > 1 && chevron("chevron-back-outline", displayIndex === 0, () => displayIndex > 0 ? setDisplayIndex(displayIndex - 1) : undefined)}

              <Column spacing={6} alignment="center" style={{ width: totalUpdateCount > 1 ? "80%" : "100%" }}>
                <Text textStyle={{ ...bodyText, fontSize: 16, fontWeight: "500" }}>
                  {`Update v${updateData![displayIndex]?.version}`}
                </Text>
                <Text textStyle={{ ...bodyText, fontSize: 14 }} numberOfLines={10}>
                  {updateData![displayIndex]?.description}
                </Text>
              </Column>

              {totalUpdateCount > 1 && chevron("chevron-forward-outline", displayIndex === totalUpdateCount - 1, () => displayIndex < totalUpdateCount - 1 ? setDisplayIndex(displayIndex + 1) : undefined)}
            </Row>

            {actions(`Install Update${totalUpdateCount > 1 ? "s" : ""}`, () => __startUpdate(0), true)}
          </>
        ) : modalState === ModalState.WAITING ? (
          <>
            <Text textStyle={{ color: colorTheme.headerTextColor, fontSize: 20, fontWeight: "700", textAlign: "center" }}>
              Module Rebooting
            </Text>

            <Row spacing={15} alignment="center">
              <Text textStyle={{ ...bodyText, fontSize: 16, fontWeight: "500" }}>
                {isConnecting ? "Reconnecting to Module..." : isScanning ? "Scanning for Module..." : (isConnected || (!isConnected && !isConnecting && !isScanning)) ? "Disconnecting from Module..." : "Unknown State"}
              </Text>
              {spinner}
            </Row>

            <Text textStyle={{ ...bodyText, fontSize: 14 }}>
              {`Update ${displayIndex + 1}/${totalUpdateCount} successfully installed.\nWaiting for module to reconnect.`}
            </Text>

            {warning("Do not close the app while updates are in progress.")}
          </>
        ) : modalState === ModalState.ERROR_APP_VERSION ? (
          <>
            <Text textStyle={{ color: colorTheme.headerTextColor, fontSize: 20, fontWeight: "700", textAlign: "center" }}>
              App Out of Date
            </Text>

            <Text textStyle={{ ...bodyText, fontSize: 16 }}>
              {`Upgrading Module Firmware\nv${firmwareVersion} → v${updateData![displayIndex].version}`}
            </Text>

            <Text textStyle={{ ...bodyText, fontSize: 14 }}>
              {`App version v${updateData![displayIndex].app_version} is required before proceeding with updates.`}
            </Text>

            {actions("Update App", updateApp, false)}
          </>
        ) : (
          <>
            <Text textStyle={{ color: colorTheme.textColor, fontSize: 16, fontWeight: "500" }}>
              {`Updating Firmware... (${updateProgress}%)`}
            </Text>

            {
              Platform.OS === "android" ?
                <LinearProgressIndicator
                  progress={updateProgress / 100}
                  color={colorTheme.buttonColor}
                  trackColor={`${colorTheme.disabledButtonColor}80`}
                  modifiers={[fillMaxWidth()]}
                />
                : <ProgressView value={updateProgress / 100} />
            }

            <Column spacing={4} alignment="center">
              <Text textStyle={{ ...bodyText, fontSize: 14 }}>
                {`(${updateSizeKB ? ((updateSizeKB * updateProgress) / 100).toFixed(2) : "Unknown "}KB/${updateSizeKB ? (updateSizeKB).toFixed(2) : "Unknown "}KB) – v${version}`}
              </Text>
              <Text textStyle={{ ...bodyText, fontSize: 14 }}>
                {description}
              </Text>
            </Column>

            {warning("Do not disconnect while module updates are in progress.")}
          </>
        )
      }

      {
        totalUpdateCount > 1 &&
        <Column spacing={2} style={{ width: "100%" }}>
          <Text textStyle={{ color: colorTheme.textColor, fontSize: 12, fontWeight: "300" }}>
            {`Update ${displayIndex + 1} / ${totalUpdateCount}`}
          </Text>
          <Text textStyle={{ color: colorTheme.disabledButtonColor, fontSize: 12 }}>
            All updates are required and will be installed sequentially. The module will restart multiple times throughout the process.
          </Text>
        </Column>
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
  )
}