import { RNHostView } from "@expo/ui";
import { Section as SwiftSection } from "@expo/ui/swift-ui";

export interface ISectionProps {
  title?: string;
  header?: React.ReactElement;
  footer?: React.ReactElement;
  children?: React.ReactNode;
}

export function Section({
  title,
  header,
  footer,
  children,
}: ISectionProps) {
  return (
    <SwiftSection
      title={title}
      header={header && <RNHostView matchContents>{header}</RNHostView>}
      footer={footer && <RNHostView matchContents={{ vertical: true }}>{footer}</RNHostView>}
    >
      {children}
    </SwiftSection>
  );
}