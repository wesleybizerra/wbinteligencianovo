export interface User {
  id: string;
  username: string;
  email: string;
  credits: number;
}

export interface ToolField {
  name: string;
  label: string;
  type: "text" | "number" | "textarea" | "select";
  placeholder?: string;
  defaultValue?: string;
  options?: { value: string; label: string }[];
  helpText?: string;
}

export interface ToolDefinition {
  id: string;
  name: string;
  description: string;
  category: "social" | "generators" | "utility";
  cost: number;
  iconName: string;
  fields: ToolField[];
}

export interface CreditOption {
  credits: number;
  priceBRL: number;
}
