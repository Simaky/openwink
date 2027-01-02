import { ImageSourcePropType, Linking, Platform } from "react-native";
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
import { BottomSheet, Column, Host, RNHostView, Row, Text } from "@expo/ui";
import { BasicAlertDialog, Button as ComposeButton, CircularProgressIndicator, FilledTonalButton, Icon, IconButton, LinearProgressIndicator, Row as ComposeRow } from "@expo/ui/jetpack-compose";
import { fillMaxWidth, size } from "@expo/ui/jetpack-compose/modifiers";
import { Button, HStack, Image, ProgressView, Spacer, Text as SwiftText, VStack } from "@expo/ui/swift-ui";
import { buttonBorderShape, buttonStyle, controlSize, disabled, font, foregroundStyle, frame, interactiveDismissDisabled, labelStyle, multilineTextAlignment, tint } from "@expo/ui/swift-ui/modifiers";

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
  const [androidIcons, setAndroidIcons] = useState([] as ImageSourcePropType[]);

  useEffect(() => {
    if (Platform.OS !== "android") return;
    Promise.all([
      IonIcons.getImageSource("chevron-back-outline", 24, colorTheme.textColor),
      IonIcons.getImageSource("chevron-forward-outline", 24, colorTheme.textColor),
    ]).then((icons) => setAndroidIcons(icons as ImageSourcePropType[]));
  }, []);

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

  const paging = totalUpdateCount > 1 && (
    Platform.OS === "android" ?
      <Column spacing={8} style={{ width: "100%" }}>
        <ComposeRow horizontalArrangement="spaceBetween" verticalAlignment="center" modifiers={[fillMaxWidth()]}>
          {
            modalState === ModalState.DESCRIPTION && androidIcons.length > 1 &&
            <IconButton enabled={displayIndex !== 0} onClick={() => displayIndex > 0 ? setDisplayIndex(displayIndex - 1) : undefined}>
              <Icon source={androidIcons[0]} tint={displayIndex === 0 ? colorTheme.disabledButtonColor : colorTheme.textColor} size={24} />
            </IconButton>
          }
          <Text textStyle={{ color: colorTheme.headerTextColor, fontSize: 14, fontWeight: "500" }}>
            {`Update ${displayIndex + 1} / ${totalUpdateCount}`}
          </Text>
          {
            modalState === ModalState.DESCRIPTION && androidIcons.length > 1 &&
            <IconButton enabled={displayIndex !== totalUpdateCount - 1} onClick={() => displayIndex < totalUpdateCount - 1 ? setDisplayIndex(displayIndex + 1) : undefined}>
              <Icon source={androidIcons[1]} tint={displayIndex === totalUpdateCount - 1 ? colorTheme.disabledButtonColor : colorTheme.textColor} size={24} />
            </IconButton>
          }
        </ComposeRow>
        <Text textStyle={{ color: `${colorTheme.textColor}B3`, fontSize: 14 }}>
          All updates are required and will be installed sequentially. The module will restart multiple times throughout the process.
        </Text>
      </Column>
      : <VStack spacing={8}>
        <HStack>
          {
            modalState === ModalState.DESCRIPTION &&
            <Button onPress={() => displayIndex > 0 ? setDisplayIndex(displayIndex - 1) : undefined} modifiers={[buttonStyle("glass"), buttonBorderShape("circle"), disabled(displayIndex === 0)]}>
              <Image systemName="chevron.left" size={17} color={colorTheme.headerTextColor} />
            </Button>
          }
          <Spacer />
          <SwiftText modifiers={[font({ textStyle: "footnote", weight: "semibold" }), foregroundStyle(colorTheme.textColor)]}>
            {`Update ${displayIndex + 1} / ${totalUpdateCount}`}
          </SwiftText>
          <Spacer />
          {
            modalState === ModalState.DESCRIPTION &&
            <Button onPress={() => displayIndex < totalUpdateCount - 1 ? setDisplayIndex(displayIndex + 1) : undefined} modifiers={[buttonStyle("glass"), buttonBorderShape("circle"), disabled(displayIndex === totalUpdateCount - 1)]}>
              <Image systemName="chevron.right" size={17} color={colorTheme.headerTextColor} />
            </Button>
          }
        </HStack>
        <SwiftText modifiers={[font({ textStyle: "footnote" }), foregroundStyle({ type: "hierarchical", style: "secondary" }), multilineTextAlignment("leading"), frame({ maxWidth: Infinity, alignment: "leading" })]}>
          All updates are required and will be installed sequentially. The module will restart multiple times throughout the process.
        </SwiftText>
      </VStack>
  );

  const title = modalState === ModalState.DESCRIPTION ?
    "Update Module Firmware" :
    modalState === ModalState.WAITING ?
      "Module Rebooting" :
      modalState === ModalState.ERROR_APP_VERSION ?
        "App Out of Date" :
        `Updating Firmware... (${updateProgress}%)`;

  const subtitle = modalState === ModalState.DESCRIPTION ?
    `Update v${version}` :
    modalState === ModalState.WAITING ?
      `Update ${displayIndex + 1}/${totalUpdateCount} successfully installed.\nWaiting for module to reconnect.` :
      modalState === ModalState.ERROR_APP_VERSION ?
        `Upgrading Module Firmware\nv${firmwareVersion} → v${version}` :
        `(${updateSizeKB ? ((updateSizeKB * updateProgress) / 100).toFixed(2) : "Unknown "}KB/${updateSizeKB ? (updateSizeKB).toFixed(2) : "Unknown "}KB) – v${version}`;

  const body = modalState === ModalState.WAITING ?
    isConnecting ? "Reconnecting to Module..." : isScanning ? "Scanning for Module..." : (isConnected || (!isConnected && !isConnecting && !isScanning)) ? "Disconnecting from Module..." : "Unknown State" :
    modalState === ModalState.ERROR_APP_VERSION ?
      `App version v${updateData?.[displayIndex]?.app_version} is required before proceeding with updates.` :
      description;

  const warning = modalState === ModalState.WAITING ? "Do not close the app while updates are in progress." : "Do not disconnect while module updates are in progress.";

  const content = updateData !== null && (
    Platform.OS === "android" ? (
      <Column spacing={16} style={{ width: "100%" }}>
        <Column spacing={8} style={{ width: "100%" }}>
          <Text textStyle={{ color: colorTheme.headerTextColor, fontSize: 24 }}>{title}</Text>
          <Text textStyle={{ color: `${colorTheme.textColor}B3`, fontSize: 14 }}>{subtitle}</Text>
        </Column>

        {
          modalState === ModalState.UPDATE &&
          <LinearProgressIndicator
            progress={updateProgress / 100}
            color={colorTheme.buttonColor}
            trackColor={`${colorTheme.disabledButtonColor}80`}
            modifiers={[fillMaxWidth()]}
          />
        }

        <Column spacing={12} style={{ width: "100%" }}>
          {
            modalState === ModalState.WAITING ?
              <Row spacing={12} alignment="center">
                <CircularProgressIndicator color={colorTheme.buttonColor} strokeWidth={3} modifiers={[size(24, 24)]} />
                <Text textStyle={{ color: colorTheme.textColor, fontSize: 14 }} numberOfLines={10}>{body}</Text>
              </Row>
              : <Text textStyle={{ color: colorTheme.textColor, fontSize: 14 }} numberOfLines={10}>{body}</Text>
          }
        </Column>

        {paging}

        {
          busy ?
            <Row spacing={5} alignment="center">
              <RNHostView matchContents>
                <IonIcons name="warning-outline" color={colorTheme.warning} size={15} />
              </RNHostView>
              <Text textStyle={{ color: colorTheme.warning, fontSize: 12 }}>{warning}</Text>
            </Row>
            : <Column spacing={8} style={{ width: "100%" }}>
              <ComposeButton
                modifiers={[fillMaxWidth()]}
                onClick={modalState === ModalState.DESCRIPTION ? () => __startUpdate(0) : updateApp}
                colors={{ containerColor: colorTheme.buttonColor, contentColor: colorTheme.buttonTextColor }}
              >
                <Text>{modalState === ModalState.DESCRIPTION ? `Install Update${totalUpdateCount > 1 ? "s" : ""}` : "Update App"}</Text>
              </ComposeButton>
              {
                modalState === ModalState.DESCRIPTION &&
                <FilledTonalButton
                  modifiers={[fillMaxWidth()]}
                  onClick={() => close(true)}
                  colors={{ containerColor: colorTheme.backgroundPrimaryColor, contentColor: colorTheme.headerTextColor }}
                >
                  <Text>Not Now</Text>
                </FilledTonalButton>
              }
            </Column>
        }
      </Column>
    ) : (
      <Column spacing={20}>
        <HStack alignment="top">
          <VStack alignment="leading" spacing={4}>
            <Image systemName="cpu" size={40} color={colorTheme.headerTextColor} />
            <SwiftText modifiers={[font({ textStyle: "title2", weight: "bold" }), foregroundStyle(colorTheme.headerTextColor)]}>{title}</SwiftText>
            <SwiftText modifiers={[font({ textStyle: "subheadline" }), foregroundStyle({ type: "hierarchical", style: "secondary" })]}>{subtitle}</SwiftText>
          </VStack>
          <Spacer />
          {
            !busy &&
            <Button role="close" label="Close" systemImage="xmark" onPress={__requestClose} modifiers={[labelStyle("iconOnly"), buttonStyle("glass"), buttonBorderShape("circle"), tint(colorTheme.headerTextColor)]} />
          }
        </HStack>

        {modalState === ModalState.UPDATE && <ProgressView value={updateProgress / 100} />}

        <VStack alignment="leading" spacing={12}>
          {
            modalState === ModalState.WAITING ?
              <Row spacing={12} alignment="center">
                <ProgressView />
                <SwiftText modifiers={[font({ textStyle: "body" }), foregroundStyle(colorTheme.textColor), multilineTextAlignment("leading"), frame({ maxWidth: Infinity, alignment: "leading" })]}>{body}</SwiftText>
              </Row>
              : <SwiftText modifiers={[font({ textStyle: "body" }), foregroundStyle(colorTheme.textColor), multilineTextAlignment("leading"), frame({ maxWidth: Infinity, alignment: "leading" })]}>{body}</SwiftText>
          }
        </VStack>

        {paging}

        {
          busy ?
            <HStack spacing={6}>
              <Image systemName="exclamationmark.triangle.fill" size={13} color={colorTheme.warning} />
              <SwiftText modifiers={[font({ textStyle: "footnote" }), foregroundStyle(colorTheme.warning)]}>{warning}</SwiftText>
            </HStack>
            : <VStack spacing={8}>
              <Button modifiers={[buttonStyle("glassProminent"), controlSize("large")]} onPress={modalState === ModalState.DESCRIPTION ? () => __startUpdate(0) : updateApp}>
                <SwiftText modifiers={[font({ textStyle: "headline" }), foregroundStyle(colorTheme.buttonTextColor), frame({ maxWidth: Infinity })]}>{modalState === ModalState.DESCRIPTION ? `Install Update${totalUpdateCount > 1 ? "s" : ""}` : "Update App"}</SwiftText>
              </Button>
            </VStack>
        }
      </Column>
    )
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
            containerColor={colorTheme.backgroundPrimaryColor}
            contentPadding={0}
            modifiers={[interactiveDismissDisabled(busy)]}
          >
            <Column style={{ paddingTop: 20, paddingBottom: 20, paddingHorizontal: 20 }}>
              {content}
            </Column>
          </BottomSheet>
      }
    </Host>
  )
}