// Core data types
export interface Organization {
  id: string
  name: string
  slug: string
  created: string
}

export interface Project {
  id: string
  name: string
  slug: string
  organizationId: string
  sshKeys: string[]
  created: string
}

export interface Resource {
  id: string
  projectId: string
  providerId: string
  type: string
  name: string
  status: string
  configuration: Record<string, any>
  access?: string
  message?: string
  created: string
}

// Provider types
export interface ProviderConfig {
  url: string
  apiKey?: string
}

export interface ProviderEndpoint {
  path: string
  method: string
  description: string
  requiresToken: boolean
}

export interface Provider {
  id: string
  name: string
  version: string
  description: string
  capabilities: string[]
  customEndpoints?: ProviderEndpoint[]
}

export interface ProvisionRequest {
  projectId: string
  providerId: string
  type: string
  name: string
  configuration: Record<string, any>
}
