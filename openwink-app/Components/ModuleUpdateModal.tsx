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

  // compose pages with icon buttons, ios with glass chevrons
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

  // ios uses the system text styles and glass, compose the m3 type scale and theme button colours
  const content = updateData !== null && (
    Platform.OS === "android" ? (
      <Column spacing={16} style={{ width: "100%" }}>
        {
          modalState === ModalState.DESCRIPTION ? (
            <>
              <Column spacing={8} style={{ width: "100%" }}>
                <Text textStyle={{ color: colorTheme.headerTextColor, fontSize: 24 }}>Update Module Firmware</Text>
                <Text textStyle={{ color: `${colorTheme.textColor}B3`, fontSize: 14 }}>{`Update v${updateData![displayIndex]?.version}`}</Text>
              </Column>

              <Column spacing={12} style={{ width: "100%" }}>
                <Text textStyle={{ color: colorTheme.textColor, fontSize: 14 }} numberOfLines={10}>{updateData![displayIndex]?.description}</Text>
              </Column>

              {paging}

              <Column spacing={8} style={{ width: "100%" }}>
                <ComposeButton
                  modifiers={[fillMaxWidth()]}
                  onClick={() => __startUpdate(0)}
                  colors={{ containerColor: colorTheme.buttonColor, contentColor: colorTheme.buttonTextColor }}
                >
                  <Text>{`Install Update${totalUpdateCount > 1 ? "s" : ""}`}</Text>
                </ComposeButton>
                <FilledTonalButton
                  modifiers={[fillMaxWidth()]}
                  onClick={() => close(true)}
                  colors={{ containerColor: colorTheme.backgroundPrimaryColor, contentColor: colorTheme.headerTextColor }}
                >
                  <Text>Not Now</Text>
                </FilledTonalButton>
              </Column>
            </>
          ) : modalState === ModalState.WAITING ? (
            <>
              <Column spacing={8} style={{ width: "100%" }}>
                <Text textStyle={{ color: colorTheme.headerTextColor, fontSize: 24 }}>Module Rebooting</Text>
                <Text textStyle={{ color: `${colorTheme.textColor}B3`, fontSize: 14 }}>{`Update ${displayIndex + 1}/${totalUpdateCount} successfully installed.\nWaiting for module to reconnect.`}</Text>
              </Column>

              <Column spacing={12} style={{ width: "100%" }}>
                <Row spacing={12} alignment="center">
                  <CircularProgressIndicator color={colorTheme.buttonColor} strokeWidth={3} modifiers={[size(24, 24)]} />
                  <Text textStyle={{ color: colorTheme.textColor, fontSize: 14 }} numberOfLines={10}>
                    {isConnecting ? "Reconnecting to Module..." : isScanning ? "Scanning for Module..." : (isConnected || (!isConnected && !isConnecting && !isScanning)) ? "Disconnecting from Module..." : "Unknown State"}
                  </Text>
                </Row>
              </Column>

              {paging}

              <Row spacing={5} alignment="center">
                <RNHostView matchContents>
                  <IonIcons name="warning-outline" color={colorTheme.warning} size={15} />
                </RNHostView>
                <Text textStyle={{ color: colorTheme.warning, fontSize: 12 }}>Do not close the app while updates are in progress.</Text>
              </Row>
            </>
          ) : modalState === ModalState.ERROR_APP_VERSION ? (
            <>
              <Column spacing={8} style={{ width: "100%" }}>
                <Text textStyle={{ color: colorTheme.headerTextColor, fontSize: 24 }}>App Out of Date</Text>
                <Text textStyle={{ color: `${colorTheme.textColor}B3`, fontSize: 14 }}>{`Upgrading Module Firmware\nv${firmwareVersion} → v${updateData![displayIndex].version}`}</Text>
              </Column>

              <Column spacing={12} style={{ width: "100%" }}>
                <Text textStyle={{ color: colorTheme.textColor, fontSize: 14 }} numberOfLines={10}>{`App version v${updateData![displayIndex].app_version} is required before proceeding with updates.`}</Text>
              </Column>

              {paging}

              <Column spacing={8} style={{ width: "100%" }}>
                <ComposeButton
                  modifiers={[fillMaxWidth()]}
                  onClick={updateApp}
                  colors={{ containerColor: colorTheme.buttonColor, contentColor: colorTheme.buttonTextColor }}
                >
                  <Text>Update App</Text>
                </ComposeButton>
              </Column>
            </>
          ) : (
            <>
              <Column spacing={8} style={{ width: "100%" }}>
                <Text textStyle={{ color: colorTheme.headerTextColor, fontSize: 24 }}>{`Updating Firmware... (${updateProgress}%)`}</Text>
                <Text textStyle={{ color: `${colorTheme.textColor}B3`, fontSize: 14 }}>{`(${updateSizeKB ? ((updateSizeKB * updateProgress) / 100).toFixed(2) : "Unknown "}KB/${updateSizeKB ? (updateSizeKB).toFixed(2) : "Unknown "}KB) – v${version}`}</Text>
              </Column>

              <LinearProgressIndicator
                progress={updateProgress / 100}
                color={colorTheme.buttonColor}
                trackColor={`${colorTheme.disabledButtonColor}80`}
                modifiers={[fillMaxWidth()]}
              />

              <Column spacing={12} style={{ width: "100%" }}>
                <Text textStyle={{ color: colorTheme.textColor, fontSize: 14 }} numberOfLines={10}>{description}</Text>
              </Column>

              {paging}

              <Row spacing={5} alignment="center">
                <RNHostView matchContents>
                  <IonIcons name="warning-outline" color={colorTheme.warning} size={15} />
                </RNHostView>
                <Text textStyle={{ color: colorTheme.warning, fontSize: 12 }}>Do not disconnect while module updates are in progress.</Text>
              </Row>
            </>
          )
        }
      </Column>
    ) : (
      <Column spacing={20} style={{ width: "100%" }}>
        {
          modalState === ModalState.DESCRIPTION ? (
            <>
              <HStack alignment="top">
                <VStack alignment="leading" spacing={4}>
                  <Image systemName="cpu" size={40} color={colorTheme.headerTextColor} />
                  <SwiftText modifiers={[font({ textStyle: "title2", weight: "bold" }), foregroundStyle(colorTheme.headerTextColor)]}>Update Module Firmware</SwiftText>
                  <SwiftText modifiers={[font({ textStyle: "subheadline" }), foregroundStyle({ type: "hierarchical", style: "secondary" })]}>{`Update v${updateData![displayIndex]?.version}`}</SwiftText>
                </VStack>
                <Spacer />
                <Button role="close" onPress={() => close(true)} modifiers={[buttonStyle("glass"), buttonBorderShape("circle")]} />
              </HStack>

              <ScrollView>
                <VStack alignment="leading" spacing={12}>
                  <SwiftText modifiers={[font({ textStyle: "body" }), foregroundStyle(colorTheme.textColor), multilineTextAlignment("leading"), frame({ maxWidth: Infinity, alignment: "leading" })]}>{updateData![displayIndex]?.description}</SwiftText>
                </VStack>
              </ScrollView>

              {paging}

              <VStack spacing={8}>
                <Button modifiers={[buttonStyle("glassProminent"), controlSize("large")]} onPress={() => __startUpdate(0)}>
                  <SwiftText modifiers={[font({ textStyle: "headline" }), foregroundStyle(colorTheme.buttonTextColor), frame({ maxWidth: Infinity })]}>{`Install Update${totalUpdateCount > 1 ? "s" : ""}`}</SwiftText>
                </Button>
                <Button modifiers={[buttonStyle("plain")]} onPress={() => close(true)}>
                  <SwiftText modifiers={[foregroundStyle(colorTheme.headerTextColor), frame({ maxWidth: Infinity }), padding({ vertical: 12 }), contentShape(shapes.rectangle())]}>Not Now</SwiftText>
                </Button>
              </VStack>
            </>
          ) : modalState === ModalState.WAITING ? (
            <>
              <HStack alignment="top">
                <VStack alignment="leading" spacing={4}>
                  <Image systemName="cpu" size={40} color={colorTheme.headerTextColor} />
                  <SwiftText modifiers={[font({ textStyle: "title2", weight: "bold" }), foregroundStyle(colorTheme.headerTextColor)]}>Module Rebooting</SwiftText>
                  <SwiftText modifiers={[font({ textStyle: "subheadline" }), foregroundStyle({ type: "hierarchical", style: "secondary" })]}>{`Update ${displayIndex + 1}/${totalUpdateCount} successfully installed.\nWaiting for module to reconnect.`}</SwiftText>
                </VStack>
                <Spacer />
              </HStack>

              <ScrollView>
                <VStack alignment="leading" spacing={12}>
                  <Row spacing={12} alignment="center">
                    <ProgressView />
                    <SwiftText modifiers={[font({ textStyle: "body" }), foregroundStyle(colorTheme.textColor), multilineTextAlignment("leading"), frame({ maxWidth: Infinity, alignment: "leading" })]}>
                      {isConnecting ? "Reconnecting to Module..." : isScanning ? "Scanning for Module..." : (isConnected || (!isConnected && !isConnecting && !isScanning)) ? "Disconnecting from Module..." : "Unknown State"}
                    </SwiftText>
                  </Row>
                </VStack>
              </ScrollView>

              {paging}

              <HStack spacing={6}>
                <Image systemName="exclamationmark.triangle.fill" size={13} color={colorTheme.warning} />
                <SwiftText modifiers={[font({ textStyle: "footnote" }), foregroundStyle(colorTheme.warning)]}>Do not close the app while updates are in progress.</SwiftText>
              </HStack>
            </>
          ) : modalState === ModalState.ERROR_APP_VERSION ? (
            <>
              <HStack alignment="top">
                <VStack alignment="leading" spacing={4}>
                  <Image systemName="cpu" size={40} color={colorTheme.headerTextColor} />
                  <SwiftText modifiers={[font({ textStyle: "title2", weight: "bold" }), foregroundStyle(colorTheme.headerTextColor)]}>App Out of Date</SwiftText>
                  <SwiftText modifiers={[font({ textStyle: "subheadline" }), foregroundStyle({ type: "hierarchical", style: "secondary" })]}>{`Upgrading Module Firmware\nv${firmwareVersion} → v${updateData![displayIndex].version}`}</SwiftText>
                </VStack>
                <Spacer />
                <Button role="close" onPress={__requestClose} modifiers={[buttonStyle("glass"), buttonBorderShape("circle")]} />
              </HStack>

              <ScrollView>
                <VStack alignment="leading" spacing={12}>
                  <SwiftText modifiers={[font({ textStyle: "body" }), foregroundStyle(colorTheme.textColor), multilineTextAlignment("leading"), frame({ maxWidth: Infinity, alignment: "leading" })]}>{`App version v${updateData![displayIndex].app_version} is required before proceeding with updates.`}</SwiftText>
                </VStack>
              </ScrollView>

              {paging}

              <VStack spacing={8}>
                <Button modifiers={[buttonStyle("glassProminent"), controlSize("large")]} onPress={updateApp}>
                  <SwiftText modifiers={[font({ textStyle: "headline" }), foregroundStyle(colorTheme.buttonTextColor), frame({ maxWidth: Infinity })]}>Update App</SwiftText>
                </Button>
              </VStack>
            </>
          ) : (
            <>
              <HStack alignment="top">
                <VStack alignment="leading" spacing={4}>
                  <Image systemName="cpu" size={40} color={colorTheme.headerTextColor} />
                  <SwiftText modifiers={[font({ textStyle: "title2", weight: "bold" }), foregroundStyle(colorTheme.headerTextColor)]}>{`Updating Firmware... (${updateProgress}%)`}</SwiftText>
                  <SwiftText modifiers={[font({ textStyle: "subheadline" }), foregroundStyle({ type: "hierarchical", style: "secondary" })]}>{`(${updateSizeKB ? ((updateSizeKB * updateProgress) / 100).toFixed(2) : "Unknown "}KB/${updateSizeKB ? (updateSizeKB).toFixed(2) : "Unknown "}KB) – v${version}`}</SwiftText>
                </VStack>
                <Spacer />
              </HStack>

              <ProgressView value={updateProgress / 100} />

              <ScrollView>
                <VStack alignment="leading" spacing={12}>
                  <SwiftText modifiers={[font({ textStyle: "body" }), foregroundStyle(colorTheme.textColor), multilineTextAlignment("leading"), frame({ maxWidth: Infinity, alignment: "leading" })]}>{description}</SwiftText>
                </VStack>
              </ScrollView>

              {paging}

              <HStack spacing={6}>
                <Image systemName="exclamationmark.triangle.fill" size={13} color={colorTheme.warning} />
                <SwiftText modifiers={[font({ textStyle: "footnote" }), foregroundStyle(colorTheme.warning)]}>Do not disconnect while module updates are in progress.</SwiftText>
              </HStack>
            </>
          )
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