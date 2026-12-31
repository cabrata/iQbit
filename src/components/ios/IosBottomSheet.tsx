import React, { PointerEvent, PropsWithChildren, useRef, useState } from "react";
import { useIsLargeScreen } from "../../utils/screenSize";
import {
  Box,
  Divider,
  Drawer,
  DrawerBody,
  DrawerCloseButton,
  DrawerContent,
  DrawerHeader,
  DrawerOverlay,
  Heading,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalHeader,
  ModalOverlay,
  ModalProps,
  useColorModeValue,
  UseDisclosureReturn,
} from "@chakra-ui/react";

export interface IosBottomSheetProps {
  title: string;
  disclosure: UseDisclosureReturn;
  modalProps?: Partial<ModalProps>;
}

const IosBottomSheet = ({
  title,
  disclosure,
  modalProps,
  children,
}: PropsWithChildren<IosBottomSheetProps>) => {
  const isLarge = useIsLargeScreen();
  const backgroundColor = useColorModeValue("#FFFFFF", "#1C1C1E");
  const borderColor = useColorModeValue(
    "rgba(60, 60, 67, 0.14)",
    "rgba(255, 255, 255, 0.12)"
  );
  const handleColor = useColorModeValue("gray.300", "gray.600");

  const dragStartY = useRef(0);
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const handleDragStart = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    dragStartY.current = event.clientY;
    setIsDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handleDragMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    setDragOffset(Math.max(0, event.clientY - dragStartY.current));
  };

  const handleDragEnd = (event: PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Ignore
    }
    setIsDragging(false);
    if (dragOffset > 100) {
      disclosure.onClose();
    }
    setDragOffset(0);
  };

  const headerTitle = (
    <Heading as="h2" size="md" fontWeight={600} noOfLines={1}>
      {title}
    </Heading>
  );

  if (isLarge) {
    return (
      <Modal
        isOpen={disclosure.isOpen}
        onClose={disclosure.onClose}
        scrollBehavior="inside"
        isCentered
        {...modalProps}
      >
        <ModalOverlay bg="blackAlpha.500" />
        <ModalContent
          bg={backgroundColor}
          border="1px solid"
          borderColor={borderColor}
          borderRadius="18px"
          mx={4}
        >
          <ModalHeader
            display="flex"
            justifyContent="space-between"
            alignItems="center"
            pb={3}
          >
            {headerTitle}
            <ModalCloseButton position="unset" size="md" />
          </ModalHeader>
          <Divider borderColor={borderColor} />
          <ModalBody py={5}>{children}</ModalBody>
        </ModalContent>
      </Modal>
    );
  }

  return (
    <Drawer
      placement="bottom"
      onClose={disclosure.onClose}
      isOpen={disclosure.isOpen}
    >
      <DrawerOverlay bg="blackAlpha.500" />
      <DrawerContent
        borderTopRadius="24px"
        w="100%"
        bg={backgroundColor}
        borderTop="1px solid"
        borderColor={borderColor}
        maxH="90dvh"
        pb="env(safe-area-inset-bottom)"
        style={{
          transform: dragOffset ? `translateY(${dragOffset}px)` : undefined,
          transition: isDragging ? "none" : "transform 180ms ease-out",
        }}
      >
        {/* Drag handle bar: drag-to-dismiss only from header handle so body scrolls freely */}
        <Box
          onPointerDown={handleDragStart}
          onPointerMove={handleDragMove}
          onPointerUp={handleDragEnd}
          onPointerCancel={handleDragEnd}
          style={{ touchAction: "none" }}
          cursor="grab"
          pt={2.5}
          pb={1}
          display="flex"
          justifyContent="center"
          aria-hidden="true"
        >
          <Box w="38px" h="5px" borderRadius="999px" bg={handleColor} />
        </Box>

        <DrawerHeader
          display="flex"
          justifyContent="space-between"
          alignItems="center"
          pt={1}
          pb={3}
        >
          {headerTitle}
          <DrawerCloseButton position="unset" size="lg" />
        </DrawerHeader>
        <Divider borderColor={borderColor} />
        <DrawerBody py={5} pb={12} overflowY="auto">
          {children}
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  );
};

export default IosBottomSheet;
