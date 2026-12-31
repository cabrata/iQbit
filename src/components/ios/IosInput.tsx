import React from "react";
import { Input, InputGroup, InputLeftAddon } from "@chakra-ui/input";
import {
  IconButton,
  InputRightAddon,
  useBoolean,
  useColorModeValue,
} from "@chakra-ui/react";
import { IoEye, IoEyeOff } from "react-icons/io5";

export interface InputProps {
  label: string;
  labelWidth: number;
  first?: boolean;
  last?: boolean;
  value: string;
  onChange: (value: string) => void;
  password?: boolean;
}

const IosInput = (props: InputProps) => {
  const bgColor = useColorModeValue("#FFFFFF", "#1C1C1E");
  const borderColor = useColorModeValue(
    "rgba(60, 60, 67, 0.22)",
    "rgba(255, 255, 255, 0.16)"
  );
  const labelColor = useColorModeValue("#374151", "#D1D5DB");
  const invalidBg = useColorModeValue("#FEECEC", "rgba(217, 45, 32, 0.18)");
  const [hidePassword, { toggle }] = useBoolean(props.password);

  const sharedAddonProps = {
    color: labelColor,
    fontSize: "sm",
    fontWeight: 500,
    justifyContent: "flex-end",
    background: "transparent",
    borderWidth: "1px",
    borderColor,
  };

  return (
    <InputGroup
      size="lg"
      bgColor={bgColor}
      borderTopRadius={props.first ? "12px" : 0}
      borderBottomRadius={props.last ? "12px" : 0}
      _invalid={{ backgroundColor: invalidBg }}
    >
      <InputLeftAddon
        {...sharedAddonProps}
        width={props.labelWidth}
        borderBottomStyle={!props.last ? "none" : undefined}
        borderTopLeftRadius={props.first ? "12px" : 0}
        borderBottomLeftRadius={props.last ? "12px" : 0}
        marginTop={!props.first ? "-1px" : undefined}
      >
        {props.label}
      </InputLeftAddon>
      <Input
        type={hidePassword ? "password" : "text"}
        autoCapitalize="off"
        aria-label={props.label}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        fontSize="md"
        bg="transparent"
        borderLeft="none"
        borderRight="none"
        borderWidth="1px"
        borderColor={borderColor}
        borderRadius={0}
        borderBottomStyle={!props.last ? "none" : undefined}
        marginTop={!props.first ? "-1px" : undefined}
        _focus={{
          borderColor: "blue.500",
          boxShadow: "none",
          zIndex: 1,
        }}
      />
      <InputRightAddon
        {...sharedAddonProps}
        width="52px"
        px={1.5}
        justifyContent="center"
        borderLeft="none"
        borderBottomStyle={!props.last ? "none" : undefined}
        borderTopRightRadius={props.first ? "12px" : 0}
        borderBottomRightRadius={props.last ? "12px" : 0}
        marginTop={!props.first ? "-1px" : undefined}
      >
        {props.password && (
          <IconButton
            aria-label={hidePassword ? "Show password" : "Hide password"}
            icon={hidePassword ? <IoEye size={18} /> : <IoEyeOff size={18} />}
            size="sm"
            variant="ghost"
            onClick={toggle}
          />
        )}
      </InputRightAddon>
    </InputGroup>
  );
};

export default IosInput;
