import React, { ReactNode } from "react";
import {
  Flex,
  FormControl,
  FormHelperText,
  FormLabel,
  InputRightAddon,
  Switch,
} from "@chakra-ui/react";
import { TorrSettings } from "../../../types";
import { useSettingsCtx } from "../useSettings";
import { Input, InputGroup } from "@chakra-ui/input";

export interface SettingsTextInputProps {
  label: string;
  settingKey: keyof TorrSettings;
  disabled?: boolean;
  helperText?: ReactNode;
  withToggle?: boolean;
  disableDefaultValue?: string;
  rightAddon?: string;
  placeholder?: string;
}

const SettingsTextInput = (props: SettingsTextInputProps) => {
  const { settings, updateSetting } = useSettingsCtx();
  const rawVal = settings?.[props.settingKey];
  const isNumberField = typeof rawVal === "number";
  const isEnabled = props.withToggle ? rawVal !== -1 && rawVal !== undefined : true;

  return (
    <Flex gap={3} w="full" alignItems="flex-end">
      {props.withToggle && (
        <FormControl w="auto" flexShrink={0}>
          <FormLabel fontSize="xs" mb={2}>
            Enabled
          </FormLabel>
          <Flex h="40px" alignItems="center">
            <Switch
              size="md"
              aria-label={`Enable ${props.label}`}
              isChecked={isEnabled}
              onChange={(event) => {
                updateSetting(
                  props.settingKey,
                  event.target.checked
                    ? Number(props.disableDefaultValue || 0)
                    : (-1 as any)
                );
              }}
            />
          </Flex>
        </FormControl>
      )}
      <FormControl flex={1} minW={0}>
        {props.label && <FormLabel fontSize="sm">{props.label}</FormLabel>}
        <InputGroup size="md">
          <Input
            placeholder={props.placeholder}
            type={isNumberField ? "number" : "text"}
            isDisabled={props.withToggle ? !isEnabled : props.disabled}
            value={
              props.withToggle && !isEnabled
                ? props.disableDefaultValue || ""
                : rawVal !== undefined && rawVal !== null
                ? String(rawVal)
                : ""
            }
            onChange={(e) => {
              if (isNumberField) {
                const parsed = parseFloat(e.target.value);
                updateSetting(
                  props.settingKey,
                  (Number.isNaN(parsed) ? 0 : parsed) as any
                );
              } else {
                updateSetting(props.settingKey, e.target.value as any);
              }
            }}
          />
          {props.rightAddon && <InputRightAddon>{props.rightAddon}</InputRightAddon>}
        </InputGroup>
        {props.helperText && (
          <FormHelperText fontSize="xs">{props.helperText}</FormHelperText>
        )}
      </FormControl>
    </Flex>
  );
};

export default SettingsTextInput;
