import React, { ReactElement } from "react";
import {
  Box,
  ColorProps,
  Flex,
  Text,
  Tooltip,
  useColorModeValue,
} from "@chakra-ui/react";
import { NavLink, useLocation } from "react-router-dom";

export interface NavButtonProps {
  path: string;
  icon: {
    active: ReactElement;
    inactive: ReactElement;
  };
  label: string;
  activeColor?: ColorProps["color"];
  collapsed?: boolean;
  onNavigate?: () => void;
}

const NavButton = ({
  path,
  icon,
  label,
  collapsed = false,
  onNavigate,
}: NavButtonProps) => {
  const location = useLocation();
  const activeBg = useColorModeValue("rgba(0, 122, 255, 0.12)", "rgba(0, 122, 255, 0.22)");
  const activeText = useColorModeValue("#005FCC", "#66ABFF");
  const idleText = useColorModeValue("#374151", "#D1D5DB");
  const hoverBg = useColorModeValue("rgba(15, 23, 42, 0.06)", "rgba(255, 255, 255, 0.08)");
  const pressedBg = useColorModeValue("rgba(15, 23, 42, 0.1)", "rgba(255, 255, 255, 0.13)");

  const isSearchMatch =
    path === "/search" && location.pathname.startsWith("/search");
  const isHomeMatch = path === "/" && location.pathname === "/";

  return (
    <NavLink
      to={path}
      onClick={onNavigate}
      aria-label={label}
      style={{ textDecoration: "none", display: "block", width: "100%" }}
    >
      {({ isActive: navActive }) => {
        const isActive =
          isHomeMatch || (path !== "/" && (navActive || isSearchMatch));

        const row = (
          <Flex
            as="span"
            position="relative"
            alignItems="center"
            justifyContent={collapsed ? "center" : "flex-start"}
            gap={collapsed ? 0 : 3}
            px={collapsed ? 0 : 3}
            minH="44px"
            w="100%"
            borderRadius="10px"
            bg={isActive ? activeBg : "transparent"}
            color={isActive ? activeText : idleText}
            fontWeight={isActive ? 600 : 500}
            transition="background-color 140ms ease, color 140ms ease"
            _hover={{ bg: isActive ? activeBg : hoverBg }}
            _active={{ bg: pressedBg }}
          >
            {isActive && (
              <Box
                aria-hidden="true"
                position="absolute"
                left="0"
                top="10px"
                bottom="10px"
                width="3px"
                borderRadius="999px"
                bg="#007AFF"
              />
            )}
            <Box
              as="span"
              display="flex"
              alignItems="center"
              justifyContent="center"
              flexShrink={0}
              aria-hidden="true"
            >
              {isActive ? icon.active : icon.inactive}
            </Box>
            {!collapsed && (
              <Text as="span" fontSize="sm" noOfLines={1}>
                {label}
              </Text>
            )}
          </Flex>
        );

        return collapsed ? (
          <Tooltip label={label} placement="right" hasArrow>
            {row}
          </Tooltip>
        ) : (
          row
        );
      }}
    </NavLink>
  );
};

export default NavButton;
