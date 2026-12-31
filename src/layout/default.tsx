import React, { PropsWithChildren, useEffect, useRef } from "react";
import {
  Box,
  Button,
  Divider,
  Drawer,
  DrawerBody,
  DrawerCloseButton,
  DrawerContent,
  DrawerHeader,
  DrawerOverlay,
  Flex,
  IconButton,
  Image,
  Text,
  Tooltip,
  useColorMode,
  useColorModeValue,
  useDisclosure,
} from "@chakra-ui/react";
import {
  IoChevronBack,
  IoChevronForward,
  IoLogOutOutline,
  IoMenu,
  IoMoonOutline,
  IoSunnyOutline,
} from "react-icons/io5";
import { useLocation, useNavigate } from "react-router-dom";
import { useLocalStorage, useReadLocalStorage } from "usehooks-ts";
import NavButton from "../components/buttons/NavButton";
import { NavGroup, PageLabels, Pages } from "../Pages";
import { logout } from "../components/Auth";
import { useResponsiveLayout } from "../utils/screenSize";
import { defaultTabs } from "../pages/TabSelectorPage";
import { GlassContainer } from "../components/GlassContainer";
import { LiquidGlassTrack } from "../components/LiquidGlassTrack";
import { useIsPWA } from "../hooks/useIsPWA";
import DraggableTransferPill from "../components/DraggableTransferPill";
import { useTransferState } from "../components/TransferStateProvider";
import roundLogo from "../images/logo_round.png";

export interface DefaultLayoutProps {}

const NAV_GROUPS: NavGroup[] = ["Torrents", "Discover", "System"];

const DefaultLayout = (props: PropsWithChildren<DefaultLayoutProps>) => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { colorMode, toggleColorMode } = useColorMode();
  const { isMobile, isTablet } = useResponsiveLayout();
  const isPWA = useIsPWA();
  const { connectionOk, serverState } = useTransferState();

  const [sidebarCollapsedPref, setSidebarCollapsedPref] =
    useLocalStorage<boolean>("iqbit-sidebar-collapsed", false);
  const collapsed = isTablet ? true : sidebarCollapsedPref;

  const moreDrawer = useDisclosure();
  const moreBtnRef = useRef<HTMLButtonElement | null>(null);

  const sidebarBg = useColorModeValue("#FFFFFF", "#1C1C1E");
  const borderColor = useColorModeValue(
    "rgba(60, 60, 67, 0.14)",
    "rgba(255, 255, 255, 0.12)"
  );
  const groupLabelColor = useColorModeValue("#6B7280", "#9CA3AF");
  const activeTabColor = useColorModeValue("#005FCC", "#66ABFF");
  const inactiveTabColor = useColorModeValue("#374151", "#D1D5DB");

  const storedTabs = useReadLocalStorage<(PageLabels | "")[]>("tabs-v2");
  const tabsSelected = storedTabs ?? defaultTabs;
  const middleTabLabel = tabsSelected[0] || "Trending";
  const rightTabLabel = tabsSelected[1] || "Search";

  const downloadsPage = Pages.find((p) => p.label === "Downloads")!;
  const settingsPage = Pages.find((p) => p.label === "Settings")!;
  const middleTabPage =
    Pages.find((p) => p.label === middleTabLabel) ||
    Pages.find((p) => p.label === "Trending")!;
  const rightTabPage =
    Pages.find((p) => p.label === rightTabLabel) ||
    Pages.find((p) => p.label === "Search")!;

  const mobileTabPages = [
    downloadsPage,
    middleTabPage,
    rightTabPage,
    settingsPage,
  ];

  // Deduplicate if user assigned the same label twice
  const uniqueMobilePages = mobileTabPages.filter(
    (p, idx, arr) => arr.findIndex((x) => x.url === p.url) === idx
  );

  const activeMobileIndex = uniqueMobilePages.findIndex((p) =>
    p.url === "/"
      ? pathname === "/"
      : p.url === "/search"
      ? pathname.startsWith("/search")
      : pathname === p.url
  );

  useEffect(() => {
    if (!isMobile && moreDrawer.isOpen) {
      moreDrawer.onClose();
    }
  }, [isMobile, moreDrawer]);

  const statusColor = !connectionOk
    ? "#D92D20"
    : serverState.connection_status === "firewalled"
    ? "#C26A00"
    : "#1F8A42";
  const statusText = !connectionOk
    ? "Disconnected"
    : serverState.connection_status === "firewalled"
    ? "Firewalled"
    : "Connected";

  const iconProps = { size: 20 };

  if (!isMobile) {
    return (
      <Box
        display="grid"
        gridTemplateColumns={collapsed ? "72px minmax(0, 1fr)" : "240px minmax(0, 1fr)"}
        minH="100dvh"
        w="100%"
        transition="grid-template-columns 200ms ease"
      >
        <Flex
          as="aside"
          aria-label="Primary navigation"
          flexDirection="column"
          bg={sidebarBg}
          borderRight="1px solid"
          borderColor={borderColor}
          position="sticky"
          top={0}
          h="100dvh"
          px={collapsed ? 2 : 3}
          py={4}
          overflowY="auto"
          overflowX="hidden"
          zIndex={20}
        >
          {/* Brand Header */}
          <Flex
            alignItems="center"
            justifyContent={collapsed ? "center" : "space-between"}
            mb={5}
            px={collapsed ? 0 : 1}
          >
            <Flex
              as="button"
              type="button"
              aria-label="iQbit Downloads home"
              onClick={() => navigate("/")}
              alignItems="center"
              gap={2.5}
              minH="40px"
              borderRadius="10px"
            >
              <Image
                src={roundLogo}
                alt="iQbit"
                width="32px"
                height="32px"
                borderRadius="8px"
                flexShrink={0}
              />
              {!collapsed && (
                <Text fontWeight={700} fontSize="lg" letterSpacing="-0.02em">
                  iQbit
                </Text>
              )}
            </Flex>
            {!collapsed && !isTablet && (
              <Tooltip label="Collapse sidebar" hasArrow>
                <IconButton
                  aria-label="Collapse sidebar"
                  aria-expanded={!collapsed}
                  icon={<IoChevronBack size={18} />}
                  size="sm"
                  variant="ghost"
                  onClick={() => setSidebarCollapsedPref(true)}
                />
              </Tooltip>
            )}
          </Flex>

          {collapsed && !isTablet && (
            <Flex justifyContent="center" mb={3}>
              <Tooltip label="Expand sidebar" placement="right" hasArrow>
                <IconButton
                  aria-label="Expand sidebar"
                  aria-expanded={false}
                  icon={<IoChevronForward size={18} />}
                  size="sm"
                  variant="ghost"
                  onClick={() => setSidebarCollapsedPref(false)}
                />
              </Tooltip>
            </Flex>
          )}

          {/* Grouped Navigation */}
          <Flex as="nav" flexDirection="column" gap={5} flex={1}>
            {NAV_GROUPS.map((group) => {
              const items = Pages.filter(
                (p) =>
                  p.group === group &&
                  (p.visibleOn.includes("sideNav") ||
                    p.visibleOn.includes("sideNavBottom"))
              );
              if (items.length === 0) return null;

              return (
                <Flex key={group} flexDirection="column" gap={1}>
                  {!collapsed && (
                    <Text
                      fontSize="xs"
                      fontWeight={600}
                      color={groupLabelColor}
                      px={3}
                      pb={1}
                    >
                      {group}
                    </Text>
                  )}
                  {items.map((page) => (
                    <NavButton
                      key={page.url}
                      path={page.url}
                      label={page.label}
                      collapsed={collapsed}
                      icon={{
                        active: page.Icon.active(iconProps),
                        inactive: page.Icon.inactive(iconProps),
                      }}
                    />
                  ))}
                </Flex>
              );
            })}
          </Flex>

          {/* Footer: Real Connection State + Theme + Log Out */}
          <Box pt={3}>
            <Divider borderColor={borderColor} mb={3} />
            <Flex
              alignItems="center"
              justifyContent={collapsed ? "center" : "space-between"}
              px={collapsed ? 0 : 2}
              mb={2}
              gap={2}
            >
              <Tooltip label={`Server status: ${statusText}`} placement="right" hasArrow>
                <Flex alignItems="center" gap={2} minW={0}>
                  <Box
                    aria-hidden="true"
                    w="8px"
                    h="8px"
                    borderRadius="full"
                    bg={statusColor}
                    flexShrink={0}
                  />
                  {!collapsed && (
                    <Text fontSize="xs" fontWeight={500} color={groupLabelColor} noOfLines={1}>
                      {statusText}
                    </Text>
                  )}
                </Flex>
              </Tooltip>

              {!collapsed && (
                <Tooltip
                  label={`Switch to ${colorMode === "dark" ? "light" : "dark"} theme`}
                  hasArrow
                >
                  <IconButton
                    aria-label={`Switch to ${colorMode === "dark" ? "light" : "dark"} theme`}
                    icon={
                      colorMode === "dark" ? (
                        <IoSunnyOutline size={18} />
                      ) : (
                        <IoMoonOutline size={18} />
                      )
                    }
                    size="sm"
                    variant="ghost"
                    onClick={toggleColorMode}
                  />
                </Tooltip>
              )}
            </Flex>

            {collapsed && (
              <Flex justifyContent="center" mb={2}>
                <Tooltip
                  label={`Switch to ${colorMode === "dark" ? "light" : "dark"} theme`}
                  placement="right"
                  hasArrow
                >
                  <IconButton
                    aria-label={`Switch to ${colorMode === "dark" ? "light" : "dark"} theme`}
                    icon={
                      colorMode === "dark" ? (
                        <IoSunnyOutline size={18} />
                      ) : (
                        <IoMoonOutline size={18} />
                      )
                    }
                    size="sm"
                    variant="ghost"
                    onClick={toggleColorMode}
                  />
                </Tooltip>
              </Flex>
            )}

            {collapsed ? (
              <Flex justifyContent="center">
                <Tooltip label="Log Out" placement="right" hasArrow>
                  <IconButton
                    aria-label="Log Out"
                    icon={<IoLogOutOutline size={20} />}
                    variant="ghost"
                    colorScheme="red"
                    w="44px"
                    h="44px"
                    onClick={logout}
                  />
                </Tooltip>
              </Flex>
            ) : (
              <Button
                variant="ghost"
                colorScheme="red"
                size="sm"
                w="100%"
                justifyContent="flex-start"
                leftIcon={<IoLogOutOutline size={18} />}
                minH="40px"
                onClick={logout}
              >
                Log Out
              </Button>
            )}
          </Box>
        </Flex>

        <Box
          as="main"
          w="100%"
          minW={0}
          px={{ md: 6, xl: 8 }}
          pt={6}
          pb={28}
        >
          <Box key={pathname} maxW="1480px" mx="auto" w="100%" minW={0} className="iqbit-page-enter">
            {props.children}
          </Box>
        </Box>

        <DraggableTransferPill />
      </Box>
    );
  }

  // Mobile Layout (< 768px)
  return (
    <Box minH="100dvh" w="100%" overflowX="clip">
      <Box
        key={pathname}
        as="main"
        px={4}
        pt="max(12px, env(safe-area-inset-top))"
        pb={isPWA ? "calc(112px + env(safe-area-inset-bottom))" : "104px"}
        w="100%"
        minW={0}
        className="iqbit-page-enter"
      >
        {props.children}
      </Box>

      {/* Floating Liquid Glass Mobile Navigation Bar (R-10 dose cap) */}
      <Flex
        position="fixed"
        left="12px"
        right="12px"
        bottom={isPWA ? "max(16px, env(safe-area-inset-bottom))" : "max(10px, env(safe-area-inset-bottom))"}
        zIndex={1000}
        gap={2.5}
        alignItems="center"
        maxW="560px"
        mx="auto"
      >
        <LiquidGlassTrack
          role="navigation"
          itemRole="button"
          ariaLabel="Bottom navigation"
          flex={1}
          minW={0}
          selectedIndex={activeMobileIndex}
          onSelect={(idx) => {
            const target = uniqueMobilePages[idx];
            if (target) navigate(target.url);
          }}
          minItemHeight={54}
          paddingPx={4}
          items={uniqueMobilePages.map((page) => ({
            key: page.url,
            label: page.shortLabel || page.label,
            ariaLabel: page.label,
            content: ({ isActive }) => (
              <Flex
                flexDirection="column"
                alignItems="center"
                justifyContent="center"
                gap="2px"
                color={isActive ? activeTabColor : inactiveTabColor}
              >
                <Box aria-hidden="true" display="flex" alignItems="center">
                  {isActive
                    ? page.Icon.active({ size: 22 })
                    : page.Icon.inactive({ size: 22 })}
                </Box>
                <Text
                  as="span"
                  fontSize="11px"
                  fontWeight={isActive ? 600 : 500}
                  lineHeight="1.15"
                  noOfLines={1}
                >
                  {page.shortLabel || page.label}
                </Text>
              </Flex>
            ),
          }))}
        />

        <GlassContainer
          flexShrink={0}
          w="62px"
          h="62px"
          display="flex"
          alignItems="center"
          justifyContent="center"
        >
          <IconButton
            ref={moreBtnRef}
            aria-label="Open menu"
            aria-expanded={moreDrawer.isOpen}
            icon={<IoMenu size={24} />}
            variant="ghost"
            borderRadius="full"
            w="54px"
            h="54px"
            color={inactiveTabColor}
            onClick={moreDrawer.onOpen}
          />
        </GlassContainer>
      </Flex>

      {/* Mobile Navigation Drawer (Escape to close, focus restored) */}
      <Drawer
        isOpen={moreDrawer.isOpen}
        placement="bottom"
        onClose={moreDrawer.onClose}
        finalFocusRef={moreBtnRef}
      >
        <DrawerOverlay />
        <DrawerContent
          bg={sidebarBg}
          borderTopRadius="24px"
          maxH="85dvh"
          pb="env(safe-area-inset-bottom)"
        >
          <DrawerHeader
            display="flex"
            alignItems="center"
            justifyContent="space-between"
            borderBottom="1px solid"
            borderColor={borderColor}
          >
            <Flex alignItems="center" gap={2.5}>
              <Image
                src={roundLogo}
                alt="iQbit"
                width="28px"
                height="28px"
                borderRadius="7px"
              />
              <Text fontWeight={700} fontSize="lg">
                iQbit
              </Text>
              <Flex alignItems="center" gap={1.5} ml={2}>
                <Box
                  aria-hidden="true"
                  w="8px"
                  h="8px"
                  borderRadius="full"
                  bg={statusColor}
                />
                <Text fontSize="xs" fontWeight={500} color={groupLabelColor}>
                  {statusText}
                </Text>
              </Flex>
            </Flex>
            <DrawerCloseButton position="unset" size="lg" />
          </DrawerHeader>
          <DrawerBody py={4}>
            <Flex flexDirection="column" gap={4}>
              {NAV_GROUPS.map((group) => {
                const items = Pages.filter(
                  (p) =>
                    p.group === group &&
                    (p.visibleOn.includes("sideNav") ||
                      p.visibleOn.includes("sideNavBottom"))
                );
                if (items.length === 0) return null;
                return (
                  <Box key={group}>
                    <Text
                      fontSize="xs"
                      fontWeight={600}
                      color={groupLabelColor}
                      px={3}
                      mb={1.5}
                    >
                      {group}
                    </Text>
                    <Flex flexDirection="column" gap={1}>
                      {items.map((page) => (
                        <NavButton
                          key={page.url}
                          path={page.url}
                          label={page.label}
                          icon={{
                            active: page.Icon.active(iconProps),
                            inactive: page.Icon.inactive(iconProps),
                          }}
                          onNavigate={moreDrawer.onClose}
                        />
                      ))}
                    </Flex>
                  </Box>
                );
              })}

              <Divider borderColor={borderColor} />

              <Flex gap={2}>
                <Button
                  flex={1}
                  minH="44px"
                  variant="outline"
                  leftIcon={
                    colorMode === "dark" ? (
                      <IoSunnyOutline size={18} />
                    ) : (
                      <IoMoonOutline size={18} />
                    )
                  }
                  onClick={toggleColorMode}
                >
                  {colorMode === "dark" ? "Light Theme" : "Dark Theme"}
                </Button>
                <Button
                  flex={1}
                  minH="44px"
                  colorScheme="red"
                  variant="outline"
                  leftIcon={<IoLogOutOutline size={18} />}
                  onClick={logout}
                >
                  Log Out
                </Button>
              </Flex>
            </Flex>
          </DrawerBody>
        </DrawerContent>
      </Drawer>
    </Box>
  );
};

export default DefaultLayout;
