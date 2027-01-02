import { BottomSheet, Column, Text } from "@expo/ui";

import { useColorTheme } from "../hooks/useColorTheme";
import { HostButton } from "./HostButton";
import { ISheetModalProps } from "./SheetModal.ios";
import { ThemeHost } from "./ThemeHost";

export function SheetModal({
  visible,
  title,
  subtitle,
  close,
  submitText,
  submit,
  disabled,
  padded,
  snapPoints,
  children,
}: ISheetModalProps) {
  const { colorTheme } = useColorTheme();

  return (
    <ThemeHost style={{ position: "absolute" }}>
      <BottomSheet
        isPresented={visible}
        onDismiss={close}
        snapPoints={snapPoints}
        containerColor={colorTheme.backgroundPrimaryColor}
        contentPadding={0}
      >
        <Column
          spacing={16}
          style={{ paddingBottom: submitText ? 20 : undefined, paddingHorizontal: padded ? 20 : undefined }}
        >
          <Column spacing={8} style={{ paddingHorizontal: padded ? undefined : 20 }}>
            <Text textStyle={{ fontSize: 22, fontWeight: "400", color: colorTheme.headerTextColor }}>{title}</Text>
            {subtitle && <Text textStyle={{ fontSize: 14, color: `${colorTheme.textColor}B3` }}>{subtitle}</Text>}
          </Column>

          {children}

          {
            submitText &&
            <Column spacing={8} style={{ paddingHorizontal: padded ? undefined : 20 }}>
              <HostButton text={submitText} primary disabled={disabled} onPress={submit!} />
              <HostButton text="Cancel" onPress={close} />
            </Column>
          }
        </Column>
      </BottomSheet>
    </ThemeHost>
  )
}