import React from "react";
import { Box, Flex, Text, useColorModeValue } from "@chakra-ui/react";

export interface SwarmVisualizerProps {
  connected: number;
  swarm: number;
  label: string;
  height?: number;
}

const SwarmVisualizer = ({
  connected,
  label,
  swarm,
}: SwarmVisualizerProps) => {
  const trackBg = useColorModeValue("gray.200", "gray.700");
  const mutedColor = useColorModeValue("#6B7280", "#9CA3AF");
  const safeConnected = Math.max(0, connected || 0);
  const safeSwarm = Math.max(0, swarm || 0);
  const ratio = safeSwarm > 0 ? Math.min(100, (safeConnected / safeSwarm) * 100) : 0;

  return (
    <Box w="100%">
      <Flex justifyContent="space-between" alignItems="baseline" mb={1.5}>
        <Text fontSize="xs" fontWeight={600} color={mutedColor}>
          {label}
        </Text>
        <Text fontSize="sm" fontWeight={600} className="tabular-nums">
          {safeConnected} / {safeSwarm}
        </Text>
      </Flex>
      <Box h="6px" borderRadius="full" bg={trackBg} overflow="hidden">
        <Box
          h="100%"
          borderRadius="full"
          bg={safeConnected > 0 ? "blue.500" : "gray.400"}
          w={`${ratio}%`}
          transition="width 240ms ease"
        />
      </Box>
    </Box>
  );
};

export default SwarmVisualizer;
