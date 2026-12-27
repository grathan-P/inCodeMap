const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:8000/api/v1";

export interface User {
  id: number;
  github_user_id: number;
  github_login: string;
  name: string | null;
  email: string | null;
  avatar_url: string | null;
}

export interface GitHubInstallation {
  id: number;
  installation_id: number;
  account_login: string;
  account_type: string;
  target_type: string | null;
  is_suspended: boolean;
  created_at: string;
  updated_at: string;
}

export interface RepositoryImport {
  import_id: number;
  repository_id: number;
  installation_id: number;
  branch: string;
  commit_sha: string | null;
  status: string;
  file_count: number;
  extracted_size_bytes: number;
  retention_policy: string;
  cleanup_status: string;
  created_at: string;
  completed_at: string | null;
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(
    `${API_BASE_URL}${endpoint}`,
    {
      ...options,
      credentials: "include",
      headers: {
        Accept: "application/json",
        ...options.headers,
      },
    }
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);

    throw new Error(
      errorData?.detail || `Request failed: ${response.status}`
    );
  }

  return response.json() as Promise<T>;
}

export const api = {
  getMe: () => request<User>("/auth/me"),

  logout: () =>
    request<{ message: string }>("/auth/logout", {
      method: "POST",
    }),

  getInstallations: () =>
    request<{
      total_count: number;
      installations: GitHubInstallation[];
    }>("/github/installations"),

  getImports: (skip = 0, limit = 20) =>
    request<{
      total: number;
      skip: number;
      limit: number;
      imports: RepositoryImport[];
    }>(`/repositories/imports?skip=${skip}&limit=${limit}`),
};

export function startGithubLogin() {
  window.location.assign(
    `${API_BASE_URL}/auth/github/login`
  );
}