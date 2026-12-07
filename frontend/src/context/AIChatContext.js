import { createContext } from "react";

// Shape is provided by AIChatProvider. Kept in its own file so the provider
// file only exports a component (keeps Vite fast refresh happy).
export const AIChatContext = createContext(null);
