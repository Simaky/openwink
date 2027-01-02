import { useNavigation, useRoute } from "@react-navigation/native";

import { AboutFooter, List, Row, Section } from "../../Components";
import { SETTINGS_DATA } from "../../helper/Constants";

export function Settings() {

  const navigate = useNavigation();
  const route = useRoute();

  return (
    <List title="Settings">
      <Section footer={<AboutFooter />}>
        {
          SETTINGS_DATA.map((c) => (
            <Row
              //@ts-ignore
              onPress={() => navigate.navigate(c.navigationName, { back: route.name })}
              icon={c.pageSymbol as any}
              title={c.pageName}
              chevron
              key={c.pageName}
            />
          ))
        }
      </Section>
    </List>
  );
}