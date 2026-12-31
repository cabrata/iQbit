import React from "react";
import { FormControl, FormLabel, Switch } from "@chakra-ui/react";
import { TorrSettings } from "../../../types";
import { useSettingsCtx } from "../useSettings";

export interface SettingsSwitchProps {
  label: string;
  settingKey: keyof TorrSettings;
  labelAbove?: boolean;
}

const SettingsSwitch = (props: SettingsSwitchProps) => {
  const { settings, updateSetting } = useSettingsCtx();
  const raw = settings?.[props.settingKey];
  const isNumericBool = typeof raw === "number";
  const checked = isNumericBool ? raw !== 0 : Boolean(raw);

  return (
    <FormControl
      display="flex"
      flexDirection={props.labelAbove ? "column" : "row"}
      alignItems={props.labelAbove ? "flex-start" : "center"}
      gap={3}
      width="auto"
    >
      {props.labelAbove && (
        <FormLabel fontSize="sm" whiteSpace="nowrap" mb={0}>
          {props.label}
        </FormLabel>
      )}
      <Switch
        size="md"
        isChecked={checked}
        onChange={(e) =>
          updateSetting(
            props.settingKey,
            (isNumericBool ? (e.target.checked ? 1 : 0) : e.target.checked) as any
          )
        }
      />
      {!props.labelAbove && (
        <FormLabel fontSize="sm" mb={0}>
          {props.label}
        </FormLabel>
      )}
    </FormControl>
  );
};

export default SettingsSwitch;
