export type ResourceType = "image" | "url" | "pdf" | "drive" | "website" | "facebook";

export interface Resource {
  type: ResourceType;
  value: string;
  name: string;
}

export interface Order {
  name: string;
  order_text: string;
  notes?: string;
  submitted_at: string;
}

export interface Session {
  id: string;
  restaurant_name: string;
  deadline: string; // ISO String
  resources: Resource[];
  status: "open" | "closed";
  created_at: string; // ISO String
  orders: Order[];
  order_count: number;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
}
