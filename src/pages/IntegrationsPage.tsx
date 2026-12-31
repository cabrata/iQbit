import React from "react";
import {
  Box,
  FormControl,
  FormLabel,
  Heading,
  Input,
  useColorModeValue,
  VStack,
} from "@chakra-ui/react";
import { useLocation } from "react-router-dom";
import { useLocalStorage } from "usehooks-ts";
import PageHeader from "../components/PageHeader";

const IntegrationsPage = () => {
  const location = useLocation();
  const isStandalone = location.pathname === "/integrations";

  const [sonarrUrl, setSonarrUrl] = useLocalStorage("iqbit-sonarr-url", "");
  const [sonarrApiKey, setSonarrApiKey] = useLocalStorage(
    "iqbit-sonarr-apikey",
    ""
  );
  const [radarrUrl, setRadarrUrl] = useLocalStorage("iqbit-radarr-url", "");
  const [radarrApiKey, setRadarrApiKey] = useLocalStorage(
    "iqbit-radarr-apikey",
    ""
  );

  const bgColor = useColorModeValue("#FFFFFF", "#1C1C1E");
  const borderColor = useColorModeValue(
    "rgba(60, 60, 67, 0.14)",
    "rgba(255, 255, 255, 0.12)"
  );
  const sonarrAccent = useColorModeValue("#0F766E", "#2DD4BF");
  const radarrAccent = useColorModeValue("#B45309", "#FBBF24");

  return (
    <Box w="100%" maxW="760px">
      {isStandalone && (
        <PageHeader
          title="Integrations"
          subtitle="Connect Sonarr and Radarr to send search results directly"
        />
      )}
      <VStack spacing={4} align="stretch">
        <Box
          p={5}
          bg={bgColor}
          border="1px solid"
          borderColor={borderColor}
          borderRadius="16px"
        >
          <Heading as="h2" size="sm" mb={4} color={sonarrAccent}>
            Sonarr Integration
          </Heading>
          <VStack spacing={3.5}>
            <FormControl>
              <FormLabel fontSize="sm">Sonarr URL</FormLabel>
              <Input
                placeholder="http://192.168.1.100:8989"
                value={sonarrUrl}
                onChange={(e) => setSonarrUrl(e.target.value)}
              />
            </FormControl>
            <FormControl>
              <FormLabel fontSize="sm">API Key</FormLabel>
              <Input
                type="password"
                placeholder="Your Sonarr API Key"
                value={sonarrApiKey}
                onChange={(e) => setSonarrApiKey(e.target.value)}
              />
            </FormControl>
          </VStack>
        </Box>

        <Box
          p={5}
          bg={bgColor}
          border="1px solid"
          borderColor={borderColor}
          borderRadius="16px"
        >
          <Heading as="h2" size="sm" mb={4} color={radarrAccent}>
            Radarr Integration
          </Heading>
          <VStack spacing={3.5}>
            <FormControl>
              <FormLabel fontSize="sm">Radarr URL</FormLabel>
              <Input
                placeholder="http://192.168.1.100:7878"
                value={radarrUrl}
                onChange={(e) => setRadarrUrl(e.target.value)}
              />
            </FormControl>
            <FormControl>
              <FormLabel fontSize="sm">API Key</FormLabel>
              <Input
                type="password"
                placeholder="Your Radarr API Key"
                value={radarrApiKey}
                onChange={(e) => setRadarrApiKey(e.target.value)}
              />
            </FormControl>
          </VStack>
        </Box>
      </VStack>
    </Box>
  );
};

export default IntegrationsPage;
