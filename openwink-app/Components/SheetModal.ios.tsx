import { BottomSheet, Button, Column, SnapPoint, Text } from "@expo/ui";
import { Button as SwiftButton, HStack, Spacer, Text as SwiftText, VStack } from "@expo/ui/swift-ui";
import { buttonBorderShape, buttonStyle, controlSize, font, foregroundStyle, frame, labelStyle, padding, tint } from "@expo/ui/swift-ui/modifiers";

import { useColorTheme } from "../hooks/useColorTheme";
import { ThemeHost } from "./ThemeHost";

export interface ISheetModalProps {
  visible: boolean;
  title: string;
  subtitle?: string;
  close: () => void;
  submitText?: string;
  submit?: () => void;
  disabled?: boolean;
  padded?: boolean;
  snapPoints?: SnapPoint[];
  children: React.ReactNode;
}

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

  const header = <SwiftText modifiers={[font({ textStyle: "title2", weight: "bold" }), foregroundStyle(colorTheme.headerTextColor)]}>{title}</SwiftText>;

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
          spacing={padded ? 20 : 12}
          style={{ paddingTop: 20, paddingBottom: submitText ? 20 : undefined, paddingHorizontal: padded ? 20 : undefined }}
        >
          <HStack alignment={subtitle || padded ? "top" : undefined} modifiers={padded ? undefined : [padding({ horizontal: 20 })]}>
            {
              subtitle ?
                <VStack alignment="leading" spacing={4}>
                  {header}
                  <SwiftText modifiers={[font({ textStyle: "subheadline" }), foregroundStyle({ type: "hierarchical", style: "secondary" })]}>{subtitle}</SwiftText>
                </VStack>
                : header
            }
            <Spacer />
            <SwiftButton role="close" label="Close" systemImage="xmark" onPress={close} modifiers={[labelStyle("iconOnly"), buttonStyle("glass"), buttonBorderShape("circle"), tint(colorTheme.headerTextColor)]} />
          </HStack>

          {children}

          {
            submitText &&
            <Column spacing={8} style={{ paddingHorizontal: padded ? undefined : 20 }}>
              <Button modifiers={[buttonStyle("glassProminent"), controlSize("large")]} disabled={disabled} onPress={submit}>
                <Text modifiers={[font({ textStyle: "headline" }), foregroundStyle(disabled ? { type: "hierarchical", style: "tertiary" } : colorTheme.buttonTextColor), frame({ maxWidth: Infinity })]}>{submitText}</Text>
              </Button>
            </Column>
          }
        </Column>
      </BottomSheet>
    </ThemeHost>
  )
}