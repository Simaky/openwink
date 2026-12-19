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
import { BottomSheet, Column, Host, RNHostView, Row, Text } from "@expo/ui";
import { BasicAlertDialog, Button as ComposeButton, CircularProgressIndicator, FilledTonalButton, LinearProgressIndicator, Row as ComposeRow } from "@expo/ui/jetpack-compose";
import { fillMaxWidth, size } from "@expo/ui/jetpack-compose/modifiers";
import { Button, HStack, Image, ProgressView, ScrollView, Spacer, Text as SwiftText, VStack } from "@expo/ui/swift-ui";
import { buttonBorderShape, buttonStyle, contentShape, controlSize, disabled, font, foregroundStyle, frame, interactiveDismissDisabled, multilineTextAlignment, padding, shapes } from "@expo/ui/swift-ui/modifiers";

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
    : <VStack spacing={8}>
      <Button modifiers={[buttonStyle("glassProminent"), controlSize("large")]} onPress={onPrimary}>
        <SwiftText modifiers={[font({ textStyle: "headline" }), foregroundStyle(colorTheme.buttonTextColor), frame({ maxWidth: Infinity })]}>{primary}</SwiftText>
      </Button>
      {
        notNow &&
        <Button modifiers={[buttonStyle("plain")]} onPress={() => close(true)}>
          <SwiftText modifiers={[foregroundStyle(colorTheme.headerTextColor), frame({ maxWidth: Infinity }), padding({ vertical: 12 }), contentShape(shapes.rectangle())]}>Not Now</SwiftText>
        </Button>
      }
    </VStack>;

  const chevron = (name: string, disabledChevron: boolean, onPress: () => void) => Platform.OS === "android" ?
    <RNHostView matchContents>
      <Pressable hitSlop={10} onPress={onPress} disabled={disabledChevron}>
        {
          ({ pressed }) => (
            <IonIcons
              name={name as any}
              size={24}
              color={
                disabledChevron ?
                  colorTheme.disabledButtonColor :
                  pressed ?
                    colorTheme.buttonColor :
                    colorTheme.textColor} />
          )
        }
      </Pressable>
    </RNHostView>
    : <Button onPress={onPress} modifiers={[buttonStyle("glass"), buttonBorderShape("circle"), disabled(disabledChevron)]}>
      <Image systemName={name === "chevron-back-outline" ? "chevron.left" : "chevron.right"} size={17} color={colorTheme.headerTextColor} />
    </Button>;

  const warning = (text: string) => Platform.OS === "android" ?
    <Row spacing={5} alignment="center">
      <RNHostView matchContents>
        <IonIcons name="warning-outline" color={colorTheme.warning} size={15} />
      </RNHostView>
      <Text textStyle={{ color: colorTheme.warning, fontSize: 12 }}>{text}</Text>
    </Row>
    : <HStack spacing={6}>
      <Image systemName="exclamationmark.triangle.fill" size={13} color={colorTheme.warning} />
      <SwiftText modifiers={[font({ textStyle: "footnote" }), foregroundStyle(colorTheme.warning)]}>{text}</SwiftText>
    </HStack>;

  const spinner = Platform.OS === "android" ?
    <CircularProgressIndicator color={colorTheme.buttonColor} strokeWidth={3} modifiers={[size(24, 24)]} />
    : <ProgressView />;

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
        <Image systemName="cpu" size={40} color={colorTheme.headerTextColor} />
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

  const paging = totalUpdateCount > 1 && (
    Platform.OS === "android" ?
      <Column spacing={8} style={{ width: "100%" }}>
        <ComposeRow horizontalArrangement="spaceBetween" verticalAlignment="center" modifiers={[fillMaxWidth()]}>
          {modalState === ModalState.DESCRIPTION && chevron("chevron-back-outline", displayIndex === 0, () => displayIndex > 0 ? setDisplayIndex(displayIndex - 1) : undefined)}
          <Text textStyle={{ color: colorTheme.headerTextColor, fontSize: 14, fontWeight: "500" }}>
            {`Update ${displayIndex + 1} / ${totalUpdateCount}`}
          </Text>
          {modalState === ModalState.DESCRIPTION && chevron("chevron-forward-outline", displayIndex === totalUpdateCount - 1, () => displayIndex < totalUpdateCount - 1 ? setDisplayIndex(displayIndex + 1) : undefined)}
        </ComposeRow>
        <Text textStyle={{ color: `${colorTheme.textColor}B3`, fontSize: 14 }}>
          All updates are required and will be installed sequentially. The module will restart multiple times throughout the process.
        </Text>
      </Column>
      : <VStack spacing={8}>
        <HStack>
          {modalState === ModalState.DESCRIPTION && chevron("chevron-back-outline", displayIndex === 0, () => displayIndex > 0 ? setDisplayIndex(displayIndex - 1) : undefined)}
          <Spacer />
          <SwiftText modifiers={[font({ textStyle: "footnote", weight: "semibold" }), foregroundStyle(colorTheme.textColor)]}>
            {`Update ${displayIndex + 1} / ${totalUpdateCount}`}
          </SwiftText>
          <Spacer />
          {modalState === ModalState.DESCRIPTION && chevron("chevron-forward-outline", displayIndex === totalUpdateCount - 1, () => displayIndex < totalUpdateCount - 1 ? setDisplayIndex(displayIndex + 1) : undefined)}
        </HStack>
        <SwiftText modifiers={[font({ textStyle: "footnote" }), foregroundStyle({ type: "hierarchical", style: "secondary" }), multilineTextAlignment("leading"), frame({ maxWidth: Infinity, alignment: "leading" })]}>
          All updates are required and will be installed sequentially. The module will restart multiple times throughout the process.
        </SwiftText>
      </VStack>
  );

  const content = updateData !== null && (
    <Column spacing={Platform.OS === "android" ? 16 : 20} style={{ width: "100%" }}>
      {
        modalState === ModalState.DESCRIPTION ? (
          <>
            {header("Update Module Firmware", `Update v${updateData![displayIndex]?.version}`, () => close(true))}

            {scroll(body(updateData![displayIndex]?.description))}

            {paging}

            {actions(`Install Update${totalUpdateCount > 1 ? "s" : ""}`, () => __startUpdate(0), true)}
          </>
        ) : modalState === ModalState.WAITING ? (
          <>
            {header("Module Rebooting", `Update ${displayIndex + 1}/${totalUpdateCount} successfully installed.\nWaiting for module to reconnect.`, null)}

            {
              scroll(
                <Row spacing={12} alignment="center">
                  {spinner}
                  {body(isConnecting ? "Reconnecting to Module..." : isScanning ? "Scanning for Module..." : (isConnected || (!isConnected && !isConnecting && !isScanning)) ? "Disconnecting from Module..." : "Unknown State")}
                </Row>
              )
            }

            {paging}

            {warning("Do not close the app while updates are in progress.")}
          </>
        ) : modalState === ModalState.ERROR_APP_VERSION ? (
          <>
            {header("App Out of Date", `Upgrading Module Firmware\nv${firmwareVersion} → v${updateData![displayIndex].version}`, __requestClose)}

            {scroll(body(`App version v${updateData![displayIndex].app_version} is required before proceeding with updates.`))}

            {paging}

            {actions("Update App", updateApp, false)}
          </>
        ) : (
          <>
            {header(`Updating Firmware... (${updateProgress}%)`, `(${updateSizeKB ? ((updateSizeKB * updateProgress) / 100).toFixed(2) : "Unknown "}KB/${updateSizeKB ? (updateSizeKB).toFixed(2) : "Unknown "}KB) – v${version}`, null)}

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

            {scroll(body(description))}

            {paging}

            {warning("Do not disconnect while module updates are in progress.")}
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
  )
}