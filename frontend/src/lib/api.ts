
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
  is_connected: boolean;
}

export interface Repository {
  id: number;
  github_repo_id?: number;
  name: string;
  full_name: string;
  description: string | null;
  private: boolean;
  default_branch: string;
  html_url: string;
  language?: string | null;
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
  repository_name: string;
}

export interface ImportResult {
  import_id: number;
  repository: string;
  branch: string;
  commit_sha: string;
  workspace_key: string;
  file_count: number;
  extracted_size: number;
  status: string;
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    credentials: "include",
    headers: {
      Accept: "application/json",
      ...(options.body
        ? { "Content-Type": "application/json" }
        : {}),
      ...options.headers,
    },
  });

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

  getLiveRepositories: (installationId: number) =>
    request<{
      total_count: number;
      repositories: Repository[];
    }>(`/github/installations/${installationId}/repositories`),

  syncRepositories: (installationId: number) =>
    request<{
      message: string;
      total_count: number;
      repositories: Repository[];
    }>(`/github/installations/${installationId}/sync`, {
      method: "POST",
    }),

  getSavedRepositories: (
    installationId: number,
    skip = 0,
    limit = 50
  ) =>
    request<{
      total: number;
      skip: number;
      limit: number;
      repositories: Repository[];
    }>(
      `/github/installations/${installationId}/saved-repositories?skip=${skip}&limit=${limit}`
    ),

  importRepository: (
    installationId: number,
    repositoryId: number,
    branch: string,
    retentionPolicy: "keep_until_deleted" | "delete_after_analysis"
  ) =>
    request<ImportResult>(
      `/github/installations/${installationId}/repositories/${repositoryId}/import`,
      {
        method: "POST",
        body: JSON.stringify({
          branch,
          retention_policy: retentionPolicy,
        }),
      }
    ),

  getImports: (skip = 0, limit = 20) =>
    request<{
      total: number;
      skip: number;
      limit: number;
      imports: RepositoryImport[];
    }>(`/repositories/imports?skip=${skip}&limit=${limit}`),

    deleteImport: (importId: number) =>
      request<{ message: string; import_id: number }>(
        `/repositories/imports/${importId}`,
        {
          method: "DELETE",
        }
      ),

    disconnectInstallation: (installationId: number) =>
      request<{
        message: string;
        installation_id: number;
        workspaces_preserved: boolean;
      }>(`/github/installations/${installationId}`, {
        method: "DELETE",
      }),
};

export function startGithubLogin() {
  window.location.assign(`${API_BASE_URL}/auth/github/login`);
}

export function startGithubAppInstallation() {
  window.location.assign(`${API_BASE_URL}/github/connect`);
}