import React, { useEffect } from "react";
import {
  ChakraProvider,
  extendTheme,
  theme as baseTheme,
  ThemeConfig,
  useColorMode,
} from "@chakra-ui/react";
import { QueryClient, QueryClientProvider } from "react-query";
import { mode } from "@chakra-ui/theme-tools";
import { AuthChecker } from "./components/Auth";
import AnnouncementChecker from "./components/AnnouncementChecker";
import FontSizeProvider from "./components/FontSizeProvider";
import { LiquidGlassProvider } from "./components/LiquidGlassProvider";
import LiquidGlassDefs from "./components/LiquidGlassDefs";

export const colors = {
  cyan: {
    "50": "#E7F7FE",
    "100": "#BBE8FC",
    "200": "#8FD9FA",
    "300": "#63CAF8",
    "400": "#37BBF6",
    "500": "#098AC3",
    "600": "#066893",
    "700": "#044562",
    "800": "#03344A",
    "900": "#022331",
  },
  yellow: {
    "50": "#FFF9E6",
    "100": "#FFEDB8",
    "200": "#FEE28A",
    "300": "#FED75D",
    "400": "#FECB2F",
    "500": "#B87A00",
    "600": "#946200",
    "700": "#704A00",
    "800": "#4D3200",
    "900": "#332100",
  },
  orange: {
    "50": "#FFF4E5",
    "100": "#FFE0B2",
    "200": "#FFCC80",
    "300": "#FFB74D",
    "400": "#FFA726",
    "500": "#C26A00",
    "600": "#A35800",
    "700": "#804500",
    "800": "#5C3200",
    "900": "#381E00",
  },
  red: {
    "50": "#FEECEC",
    "100": "#FCD1D1",
    "200": "#F7A2A2",
    "300": "#F17474",
    "400": "#EA4E4E",
    "500": "#D92D20",
    "600": "#B42318",
    "700": "#912018",
    "800": "#7A271A",
    "900": "#55160C",
  },
  green: {
    "50": "#EAF8EE",
    "100": "#C7ECD2",
    "200": "#9BDDB0",
    "300": "#6BCB8B",
    "400": "#3DB767",
    "500": "#1F8A42",
    "600": "#197236",
    "700": "#145A2B",
    "800": "#0E4220",
    "900": "#092A14",
  },
  blue: {
    "50": "#EBF4FF",
    "100": "#CCE3FF",
    "200": "#99C7FF",
    "300": "#66ABFF",
    "400": "#3390FF",
    "500": "#007AFF",
    "600": "#0062CC",
    "700": "#004999",
    "800": "#003166",
    "900": "#001833",
  },
  gray: {
    "50": "#F2F2F7",
    "75": "#E9E9EF",
    "100": "#E5E5EA",
    "200": "#D1D1D6",
    "300": "#C7C7CC",
    "400": "#AEAEB2",
    "500": "#6E6E73",
    "600": "#545458",
    "700": "#3A3A3C",
    "800": "#2C2C2E",
    "900": "#1C1C1E",
  },
  grayAlpha: {
    "50": "rgba(120, 120, 128, 0.06)",
    "100": "rgba(120, 120, 128, 0.08)",
    "200": "rgba(120, 120, 128, 0.12)",
    "300": "rgba(120, 120, 128, 0.18)",
    "400": "rgba(120, 120, 128, 0.24)",
    "500": "rgba(120, 120, 128, 0.36)",
    "600": "rgba(120, 120, 128, 0.48)",
    "700": "rgba(120, 120, 128, 0.64)",
    "800": "rgba(120, 120, 128, 0.80)",
    "900": "rgba(120, 120, 128, 0.92)",
  },
};

const systemFontStack =
  '-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "Segoe UI", system-ui, sans-serif';

const ChakraConfig: ThemeConfig = {
  useSystemColorMode: true,
  initialColorMode: "system",
};

const breakpoints = {
  sm: "480px",
  md: "768px",
  lg: "1024px",
  xl: "1200px",
  "2xl": "1536px",
};

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
    },
  },
});

const defaultSolidVariant = baseTheme.components.Button.variants?.solid;

const fieldOutlineStyles = (props: any) => ({
  field: {
    borderColor: mode("rgba(60, 60, 67, 0.22)", "rgba(255, 255, 255, 0.16)")(props),
    bg: mode("#FFFFFF", "rgba(255, 255, 255, 0.04)")(props),
    _hover: {
      borderColor: mode("rgba(60, 60, 67, 0.36)", "rgba(255, 255, 255, 0.28)")(props),
    },
  },
});

const theme = extendTheme({
  colors,
  breakpoints,
  config: ChakraConfig,
  fonts: {
    heading: systemFontStack,
    body: systemFontStack,
  },
  styles: {
    global: (props: any) => ({
      "html, body": {
        backgroundColor: mode("#F2F2F7", "#000000")(props),
        color: mode("#111827", "#F2F2F7")(props),
        minHeight: "100dvh",
      },
    }),
  },
  components: {
    Button: {
      defaultProps: {
        borderRadius: "10px",
      },
      variants: {
        solid: (props: any) => {
          if (props.colorScheme === "blue") {
            return {
              bg: "#007AFF",
              color: "#FFFFFF",
              _hover: {
                bg: "#0062CC",
                _disabled: { bg: "#007AFF", opacity: 0.45 },
              },
              _active: { bg: "#004999" },
              _disabled: { bg: "#007AFF", opacity: 0.45 },
            };
          }
          if (props.colorScheme === "gray" || !props.colorScheme) {
            return {
              bg: mode("#E5E5EA", "#2C2C2E")(props),
              color: mode("#111827", "#F2F2F7")(props),
              _hover: {
                bg: mode("#D1D1D6", "#3A3A3C")(props),
                _disabled: { bg: mode("#E5E5EA", "#2C2C2E")(props), opacity: 0.45 },
              },
              _active: {
                bg: mode("#C7C7CC", "#48484A")(props),
              },
            };
          }
          if (typeof defaultSolidVariant === "function") {
            return defaultSolidVariant(props);
          }
          return defaultSolidVariant || {};
        },
        outline: (props: any) => {
          if (props.colorScheme === "gray" || !props.colorScheme) {
            return {
              borderColor: mode("rgba(60, 60, 67, 0.24)", "rgba(255, 255, 255, 0.2)")(props),
              color: mode("#111827", "#F2F2F7")(props),
              _hover: {
                bg: mode("rgba(15, 23, 42, 0.05)", "rgba(255, 255, 255, 0.08)")(props),
              },
              _active: {
                bg: mode("rgba(15, 23, 42, 0.09)", "rgba(255, 255, 255, 0.13)")(props),
              },
            };
          }
          const baseOutline = baseTheme.components.Button.variants?.outline;
          if (typeof baseOutline === "function") return baseOutline(props);
          return baseOutline || {};
        },
      },
    },
    Switch: {
      baseStyle: (props: any) => ({
        track: {
          bg: mode("#C7C7CC", "#3A3A3C")(props),
          _checked: {
            bg: "#007AFF",
          },
        },
        thumb: {
          bg: "#FFFFFF",
          boxShadow: "0 1px 3px rgba(0, 0, 0, 0.24)",
        },
      }),
    },
    Progress: {
      baseStyle: (props: any) => ({
        track: {
          bg: mode("#E5E5EA", "#2C2C2E")(props),
        },
        filledTrack: {
          transition: "width 320ms cubic-bezier(0.22, 1, 0.36, 1)",
        },
      }),
    },
    Input: {
      defaultProps: {
        focusBorderColor: "blue.500",
      },
      variants: {
        outline: fieldOutlineStyles,
      },
    },
    Select: {
      defaultProps: {
        focusBorderColor: "blue.500",
      },
      variants: {
        outline: fieldOutlineStyles,
      },
    },
    Textarea: {
      defaultProps: {
        focusBorderColor: "blue.500",
      },
      variants: {
        outline: (props: any) => ({
          borderColor: mode("rgba(60, 60, 67, 0.22)", "rgba(255, 255, 255, 0.16)")(props),
          bg: mode("#FFFFFF", "rgba(255, 255, 255, 0.04)")(props),
          _hover: {
            borderColor: mode("rgba(60, 60, 67, 0.36)", "rgba(255, 255, 255, 0.28)")(props),
          },
        }),
      },
    },
  },
});

const ThemeColorSync: React.FC = () => {
  const { colorMode } = useColorMode();

  useEffect(() => {
    document.documentElement.dataset.theme = colorMode;
    document.documentElement.style.colorScheme = colorMode;

    const hex = colorMode === "dark" ? "#000000" : "#F2F2F7";
    const metas = document.querySelectorAll('meta[name="theme-color"]');
    if (metas.length === 0) {
      const m = document.createElement("meta");
      m.name = "theme-color";
      m.content = hex;
      document.head.appendChild(m);
    } else {
      metas.forEach((m) => {
        m.setAttribute("content", hex);
      });
    }
  }, [colorMode]);

  return null;
};

function App() {
  return (
    <ChakraProvider theme={theme} cssVarsRoot="body">
      <ThemeColorSync />
      <QueryClientProvider client={queryClient}>
        <LiquidGlassProvider>
          <LiquidGlassDefs />
          <FontSizeProvider>
            <AnnouncementChecker>
              <AuthChecker />
            </AnnouncementChecker>
          </FontSizeProvider>
        </LiquidGlassProvider>
      </QueryClientProvider>
    </ChakraProvider>
  );
}

export default App;
