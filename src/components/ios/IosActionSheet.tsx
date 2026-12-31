import {
  Box,
  Icon,
  Menu,
  MenuButton,
  MenuDivider,
  MenuItem,
  MenuList,
  useColorModeValue,
  UseDisclosureReturn,
} from "@chakra-ui/react";
import React, { PropsWithChildren, ReactElement } from "react";
import { IoCheckmark } from "react-icons/io5";

export type IosActionSheetOptions = {
  label: string;
  onClick: () => void;
  danger?: boolean;
  checked?: boolean;
  dividerBefore?: boolean;
};

export interface IosActionSheetProps<Y> {
  disclosure: UseDisclosureReturn;
  options: IosActionSheetOptions[];
  trigger?: ReactElement<Y>;
}

function IosActionSheet<Y>({
  options,
  disclosure,
  trigger,
}: PropsWithChildren<IosActionSheetProps<Y>>) {
  const menuBg = useColorModeValue("#FFFFFF", "#2C2C2E");
  const borderColor = useColorModeValue(
    "rgba(60, 60, 67, 0.16)",
    "rgba(255, 255, 255, 0.14)"
  );
  const hoverBg = useColorModeValue("rgba(0, 0, 0, 0.05)", "rgba(255, 255, 255, 0.09)");
  const dangerColor = useColorModeValue("#B42318", "#FF6B6B");
  const textColor = useColorModeValue("#111827", "#F2F2F7");

  // Preserve caller's array order without mutating props
  const items = options.slice();

  return (
    <Menu
      isOpen={disclosure.isOpen}
      onClose={disclosure.onClose}
      placement="bottom-end"
      isLazy
    >
      {trigger ? (
        <MenuButton as={Box} display="inline-flex">
          {trigger}
        </MenuButton>
      ) : (
        <MenuButton
          aria-hidden="true"
          tabIndex={-1}
          position="fixed"
          top="-9999px"
          left="-9999px"
          w={0}
          h={0}
          p={0}
        />
      )}
      <MenuList
        bg={menuBg}
        border="1px solid"
        borderColor={borderColor}
        borderRadius="14px"
        shadow="xl"
        zIndex={1500}
        minW="220px"
        maxH="380px"
        overflowY="auto"
        p={1.5}
      >
        {items.map((option, index) => (
          <React.Fragment key={`${option.label}-${index}`}>
            {option.dividerBefore && <MenuDivider borderColor={borderColor} my={1} />}
            <MenuItem
              onClick={() => {
                disclosure.onClose();
                option.onClick();
              }}
              color={option.danger ? dangerColor : textColor}
              bg="transparent"
              _hover={{ bg: hoverBg }}
              _focus={{ bg: hoverBg }}
              borderRadius="9px"
              minH="40px"
              px={3}
              justifyContent="space-between"
              fontSize="sm"
              fontWeight={option.danger ? 600 : 500}
            >
              <span>{option.label}</span>
              {option.checked && (
                <Icon as={IoCheckmark} fontSize="lg" color="blue.500" ml={4} />
              )}
            </MenuItem>
          </React.Fragment>
        ))}
      </MenuList>
    </Menu>
  );
}

export default IosActionSheet;
