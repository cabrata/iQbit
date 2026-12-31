import React from "react";
import {
  AspectRatio,
  Box,
  Flex,
  Grid,
  Image,
  Text,
  useColorModeValue,
} from "@chakra-ui/react";
import { useIsTouchDevice } from "../hooks/useIsTouchDevice";

export interface PosterGridProps<T> {
  list: T[];
  keyExtractor: (item: T) => string;
  images: (item: T) => {
    small: string;
    large: string;
  };
  titleExtractor: (item: T) => string;
  onSelect: (item: T) => void;
  emptyMessage?: string;
}

export function PosterGrid<T>(props: PosterGridProps<T>) {
  const isTouch = useIsTouchDevice();
  const placeholderBg = useColorModeValue("gray.200", "gray.800");
  const mutedColor = useColorModeValue("#5B616E", "#A1A7B3");

  if (props.list.length === 0) {
    if (!props.emptyMessage) return null;
    return (
      <Text fontSize="sm" color={mutedColor} py={8} textAlign="center" w="100%">
        {props.emptyMessage}
      </Text>
    );
  }

  return (
    <Grid
      gap={3}
      pt={2}
      w="100%"
      templateColumns={{
        base: "repeat(2, minmax(0, 1fr))",
        sm: "repeat(3, minmax(0, 1fr))",
        md: "repeat(4, minmax(0, 1fr))",
        xl: "repeat(5, minmax(0, 1fr))",
      }}
      mb={6}
    >
      {props.list.map((movie) => {
        const title = props.titleExtractor(movie);
        const imgs = props.images(movie);
        return (
          <AspectRatio
            role="group"
            key={props.keyExtractor(movie)}
            ratio={2 / 3}
            w="100%"
            rounded="14px"
            overflow="hidden"
            bg={placeholderBg}
          >
            <Box position="relative" w="100%" h="100%">
              <Image
                src={imgs.large || imgs.small}
                fallbackSrc={imgs.small}
                alt={title}
                w="100%"
                h="100%"
                objectFit="cover"
                loading="lazy"
              />
              <Flex
                as="button"
                type="button"
                aria-label={`Open ${title}`}
                position="absolute"
                inset={0}
                w="100%"
                h="100%"
                py={3}
                px={3}
                bgGradient="linear(to-t, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0.2) 55%, transparent 100%)"
                alignItems="flex-end"
                textAlign="left"
                opacity={isTouch ? 1 : 0}
                _groupHover={{ opacity: 1 }}
                _focusVisible={{ opacity: 1 }}
                transition="opacity 180ms ease-in-out"
                onClick={() => props.onSelect(movie)}
              >
                <Text fontSize="sm" fontWeight={600} color="white" noOfLines={2}>
                  {title}
                </Text>
              </Flex>
            </Box>
          </AspectRatio>
        );
      })}
    </Grid>
  );
}

export default PosterGrid;
