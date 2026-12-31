import { Box, BoxProps } from "@chakra-ui/react";
import React from "react";

export const GlassContainer = React.forwardRef<
  HTMLDivElement,
  BoxProps & { noTint?: boolean }
>(({ noTint: _noTint, className, children, ...props }, ref) => {
  return (
    <Box
      ref={ref}
      borderRadius="9999px"
      {...props}
      className={`liquid-glass-surface${className ? ` ${className}` : ""}`}
    >
      {children}
    </Box>
  );
});

GlassContainer.displayName = "GlassContainer";
