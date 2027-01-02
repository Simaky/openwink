import { useEffect, useState } from "react";
import { useNavigation } from "@react-navigation/native";

import { CustomCommandStore } from "../../../Storage";
import { MainView } from "./MainView";
import { ModifyType, ModifyView } from "./ModifyView";

enum PageType {
  MAIN,
  MODIFY,
}

export function CreateCustomCommand() {

  const [pageState, setPageState] = useState(CustomCommandStore.getAll().length > 0 ? PageType.MAIN : PageType.MODIFY);
  const [modifyType, setModifyType] = useState(ModifyType.CREATE);
  const [commandName, setCommandName] = useState("");

  const navigation = useNavigation();
  useEffect(() => {
    navigation.setOptions({
      title: pageState === PageType.MAIN ? "Create Custom Commands" : modifyType === ModifyType.CREATE ? "Create Command" : "Edit Command",
      // a prevented ios swipe pops the screen and pushes it back
      gestureEnabled: pageState === PageType.MAIN,
    });
  }, [pageState, modifyType]);

  return (
    <>
      {
        pageState === PageType.MAIN ? (
          <MainView
            setModifyType={(type) => { setModifyType(type); setPageState(PageType.MODIFY); }}
            setEditCommandName={setCommandName}
          />
        ) : (
          <ModifyView
            type={modifyType}
            commandName={commandName}
            onDiscard={() => setPageState(PageType.MAIN)}
            onSave={() => setPageState(PageType.MAIN)}
          />
        )
      }
    </>
  )
}