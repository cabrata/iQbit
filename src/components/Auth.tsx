import React, { useState } from "react";
import {
  Alert,
  AlertIcon,
  Box,
  Button,
  Flex,
  FormControl,
  Heading,
  IconButton,
  Text,
  useColorMode,
  useColorModeValue,
  VStack,
} from "@chakra-ui/react";
import { IoMoonOutline, IoSunnyOutline } from "react-icons/io5";
import LogoHeader from "./LogoHeader";
import IosInput from "./ios/IosInput";
import { TorrClient } from "../utils/TorrClient";
import { LoggedInRoutes } from "../Routes";
import { CredsLocalStorageKey, useLogin } from "../utils/useLogin";
import { useQuery } from "react-query";

export const AuthChecker = () => {
  const { localCreds } = useLogin();

  const { isSuccess: isWhiteListed } = useQuery(
    "versionCheck",
    TorrClient.getVersion,
    { retry: false }
  );

  const isLoggedIn = Boolean(localCreds.password && localCreds.username);

  if (isLoggedIn || isWhiteListed) {
    return <LoggedInRoutes />;
  }
  return <AuthView />;
};

export const logout = async () => {
  window.localStorage.setItem(CredsLocalStorageKey, "");
  try {
    await TorrClient.logout();
  } catch {
    // Proceed clearing local session even if server logout errors
  }
  document.cookie = "SID=; Max-Age=0; path=/; domain=" + window.location.host;
  window.location.reload();
};

export const AuthView = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const { handleLogin, formError } = useLogin();
  const { colorMode, toggleColorMode } = useColorMode();

  const cardBg = useColorModeValue("#FFFFFF", "#1C1C1E");
  const borderColor = useColorModeValue(
    "rgba(60, 60, 67, 0.14)",
    "rgba(255, 255, 255, 0.12)"
  );
  const mutedColor = useColorModeValue("#5B616E", "#A1A7B3");

  return (
    <Flex
      minH="100dvh"
      w="100%"
      alignItems="center"
      justifyContent="center"
      px={4}
      py={10}
      position="relative"
    >
      <IconButton
        aria-label={`Switch to ${colorMode === "dark" ? "light" : "dark"} theme`}
        icon={colorMode === "dark" ? <IoSunnyOutline size={20} /> : <IoMoonOutline size={20} />}
        variant="ghost"
        position="fixed"
        top="max(16px, env(safe-area-inset-top))"
        right="16px"
        onClick={toggleColorMode}
      />

      <Box
        w="100%"
        maxW="420px"
        bg={cardBg}
        border="1px solid"
        borderColor={borderColor}
        borderRadius="20px"
        p={{ base: 6, sm: 8 }}
      >
        <VStack spacing={5} align="stretch">
          <LogoHeader />

          <Box textAlign="center">
            <Heading as="h2" size="sm" mb={1}>
              Sign in to qBittorrent
            </Heading>
            <Text fontSize="xs" color={mutedColor}>
              Enter your WebUI credentials to manage transfers.
            </Text>
          </Box>

          <FormControl
            as="form"
            isInvalid={Boolean(formError)}
            onSubmit={(e) => {
              e.preventDefault();
              handleLogin({ username, password });
            }}
          >
            <Box>
              <IosInput
                label="Username"
                labelWidth={105}
                first
                value={username}
                onChange={setUsername}
              />
              <IosInput
                label="Password"
                password
                labelWidth={105}
                last
                value={password}
                onChange={setPassword}
              />
            </Box>

            {formError && (
              <Alert status="error" borderRadius="12px" mt={4}>
                <AlertIcon />
                <Text fontSize="xs">{formError}</Text>
              </Alert>
            )}

            <Button
              w="100%"
              colorScheme="blue"
              size="lg"
              mt={6}
              type="submit"
            >
              Sign In
            </Button>
          </FormControl>
        </VStack>
      </Box>
    </Flex>
  );
};
