import type { ProviderConfig } from "@/types";

// Default fallback configuration
const defaultProviderConfigs: ProviderConfig[] = [
  {
    url: "http://localhost:3001",
    apiKey: "",
  },
  {
    url: "http://localhost:3002",
    apiKey: "",
  },
];

// Load provider configuration from root config.json
export async function loadProviderConfigs(): Promise<ProviderConfig[]> {
  try {
    const response = await fetch("/config.json");
    if (response.ok) {
      const config = await response.json();
      return config.providers || defaultProviderConfigs;
    } else {
      console.warn("Failed to load config.json, using default provider list");
      return defaultProviderConfigs;
    }
  } catch (error) {
    console.error("Error loading provider configuration:", error);
    return defaultProviderConfigs;
  }
}
