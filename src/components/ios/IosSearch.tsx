import React from "react";
import {
  Button,
  Flex,
  IconButton,
  Input,
  InputGroup,
  InputLeftElement,
  InputProps,
  InputRightElement,
  useColorModeValue,
} from "@chakra-ui/react";
import { IoClose, IoSearch } from "react-icons/io5";

export interface IosSearchProps extends InputProps {
  onSearch: () => void;
  isLoading: boolean;
  startStop?: boolean;
}

const IosSearch = ({ onSearch, isLoading, startStop, value, onChange, ...props }: IosSearchProps) => {
  const inputBg = useColorModeValue("#FFFFFF", "#1C1C1E");
  const borderColor = useColorModeValue(
    "rgba(60, 60, 67, 0.16)",
    "rgba(255, 255, 255, 0.14)"
  );
  const mutedColor = useColorModeValue("#5B616E", "#A1A7B3");
  const hasValue = Boolean(value && String(value).length > 0);

  return (
    <Flex
      as="form"
      w="100%"
      gap={2.5}
      alignItems="center"
      onSubmit={(e) => {
        e.preventDefault();
        if (hasValue || isLoading) {
          onSearch();
        }
      }}
    >
      <InputGroup flex={1} minW={0} size="md">
        <InputLeftElement pointerEvents="none" color={mutedColor}>
          <IoSearch size={18} aria-hidden="true" />
        </InputLeftElement>
        <Input
          bg={inputBg}
          border="1px solid"
          borderColor={borderColor}
          borderRadius="12px"
          value={value}
          onChange={onChange}
          aria-label={props.placeholder || "Search"}
          {...props}
        />
        {hasValue && onChange && (
          <InputRightElement>
            <IconButton
              aria-label="Clear search query"
              icon={<IoClose size={16} />}
              size="xs"
              variant="ghost"
              onClick={() =>
                onChange({ target: { value: "" } } as React.ChangeEvent<HTMLInputElement>)
              }
            />
          </InputRightElement>
        )}
      </InputGroup>
      <Button
        type="submit"
        isDisabled={!hasValue && !startStop}
        isLoading={isLoading}
        leftIcon={<IoSearch size={18} />}
        colorScheme="blue"
        px={{ base: 4, md: 6 }}
        minH="40px"
        borderRadius="12px"
        flexShrink={0}
      >
        {startStop && isLoading ? "Stop" : "Search"}
      </Button>
    </Flex>
  );
};

export default IosSearch;
