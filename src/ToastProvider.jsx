import { ChakraProvider } from "@chakra-ui/react";

export default function ToastProvider({ children }) {
  return (
    <ChakraProvider resetCSS={false} disableGlobalStyle>
      {children}
    </ChakraProvider>
  );
}
