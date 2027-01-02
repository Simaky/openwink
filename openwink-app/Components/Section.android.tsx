import { RNHostView } from "@expo/ui";
import { Column, Text, useMaterialColors } from "@expo/ui/jetpack-compose";
import { clip, fillMaxWidth, padding, Shapes } from "@expo/ui/jetpack-compose/modifiers";

import { ISectionProps } from "./Section.ios";

export function Section({
  title,
  header,
  footer,
  children,
}: ISectionProps) {
  const colors = useMaterialColors();

  return (
    <Column verticalArrangement={{ spacedBy: 4 }} modifiers={[fillMaxWidth()]}>
      {
        (header || title) &&
        <Column modifiers={[padding(16, 0, 16, 8)]}>
          {header ? <RNHostView matchContents>{header}</RNHostView> : <Text color={colors.onSurfaceVariant} style={{ typography: "titleMedium" }}>{title}</Text>}
        </Column>
      }

      <Column verticalArrangement={{ spacedBy: 2 }} modifiers={[fillMaxWidth(), clip(Shapes.RoundedCorner(20))]}>
        {children}
      </Column>

      {
        footer &&
        <Column modifiers={[padding(16, 4, 16, 0)]}>
          <RNHostView matchContents={{ vertical: true }}>{footer}</RNHostView>
        </Column>
      }
    </Column>
  );
}