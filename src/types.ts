export interface VoteItem {
  id: string;
  title: string;
  description: string;
  category: string; // e.g., 'Core Platform', 'AI Initiatives', 'UX & Design', 'Integrations'
  votes: number;
  color: string; // 'slate', 'indigo', 'emerald', 'rose', 'amber', 'cyberpunk'
  creator: string;
  createdAt: string;
}

export interface NetworkTrafficLog {
  id: string;
  timestamp: string;
  method: "GET" | "POST" | "DELETE" | "PUT";
  url: string;
  status: number;
  reqBody: string;
  resBody: string;
  durationMs: number;
}
