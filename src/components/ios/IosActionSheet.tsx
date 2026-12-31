import {
  Box,
  Icon,
  Menu,
  MenuButton,
  MenuDivider,
  MenuItem,
  MenuList,
  Portal,
  Text,
  useColorModeValue,
  UseDisclosureReturn,
  useMenuButton,
} from "@chakra-ui/react";
import React, { PropsWithChildren, ReactElement } from "react";
import { IoCheckmark } from "react-icons/io5";

export type IosActionSheetOptions = {
  label: string;
  onClick: () => void;
  danger?: boolean;
  checked?: boolean;
  dividerBefore?: boolean;
  icon?: React.ReactElement;
  sectionTitle?: string;
};

export interface IosActionSheetProps<Y> {
  disclosure: UseDisclosureReturn;
  options: IosActionSheetOptions[];
  trigger?: ReactElement<Y>;
}

const TriggerBridge: React.FC<{ trigger: ReactElement }> = ({ trigger }) => {
  const buttonProps = useMenuButton();
  return React.cloneElement(trigger, {
    ...buttonProps,
    onClick: (e: React.MouseEvent) => {
      e.stopPropagation();
      buttonProps.onClick?.(e);
    },
  });
};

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
  const mutedColor = useColorModeValue("#6B7280", "#9CA3AF");
  const scrollThumb = useColorModeValue("rgba(15, 23, 42, 0.22)", "rgba(255, 255, 255, 0.24)");

  // Preserve caller's array order without mutating props
  const items = options.slice();

  return (
    <Menu
      isOpen={disclosure.isOpen}
      onOpen={disclosure.onOpen}
      onClose={disclosure.onClose}
      placement="bottom-end"
      strategy="fixed"
      modifiers={[
        { name: "flip", options: { padding: 12 } },
        { name: "preventOverflow", options: { padding: 12, altAxis: true } },
      ]}
      isLazy
      autoSelect={false}
    >
      {trigger ? (
        <TriggerBridge trigger={trigger} />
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
      <Portal>
        <MenuList
          bg={menuBg}
          border="1px solid"
          borderColor={borderColor}
          borderRadius="14px"
          shadow="xl"
          zIndex={1500}
          minW="236px"
          maxH="min(52dvh, 420px)"
          overflowY="auto"
          p={1.5}
          sx={{
            scrollbarWidth: "thin",
            scrollbarColor: `${scrollThumb} transparent`,
            "&::-webkit-scrollbar": { width: "6px" },
            "&::-webkit-scrollbar-track": { background: "transparent" },
            "&::-webkit-scrollbar-thumb": {
              background: scrollThumb,
              borderRadius: "9999px",
            },
          }}
        >
          {items.map((option, index) => (
            <React.Fragment key={`${option.label}-${index}`}>
              {option.dividerBefore && <MenuDivider borderColor={borderColor} my={1} />}
              {option.sectionTitle && (
                <Text
                  px={3}
                  pt={1}
                  pb={0.5}
                  fontSize="10px"
                  fontWeight={700}
                  letterSpacing="0.06em"
                  textTransform="uppercase"
                  color={mutedColor}
                >
                  {option.sectionTitle}
                </Text>
              )}
              <MenuItem
                onClick={(e) => {
                  e.stopPropagation();
                  disclosure.onClose();
                  option.onClick();
                }}
                color={option.danger ? dangerColor : textColor}
                bg="transparent"
                _hover={{ bg: hoverBg }}
                _focus={{ bg: hoverBg }}
                borderRadius="8px"
                minH="32px"
                py={1.5}
                px={3}
                justifyContent="space-between"
                fontSize="13px"
                fontWeight={option.danger ? 600 : 500}
              >
                <Box as="span" display="inline-flex" alignItems="center" gap={2.5} minW={0}>
                  {option.icon && (
                    <Box
                      as="span"
                      display="inline-flex"
                      alignItems="center"
                      flexShrink={0}
                      opacity={option.danger ? 0.95 : 0.78}
                    >
                      {option.icon}
                    </Box>
                  )}
                  <Box as="span" noOfLines={1}>
                    {option.label}
                  </Box>
                </Box>
                {option.checked && (
                  <Icon as={IoCheckmark} fontSize="lg" color="blue.500" ml={4} />
                )}
              </MenuItem>
            </React.Fragment>
          ))}
        </MenuList>
      </Portal>
    </Menu>
  );
}

export default IosActionSheet;
