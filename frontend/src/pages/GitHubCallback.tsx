
import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../lib/api";

export default function GitHubCallback() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [message, setMessage] = useState("Completing GitHub App setup...");

  useEffect(() => {
    let active = true;

    async function completeSetup() {
      if (params.get("status") !== "success") {
        setMessage("GitHub App setup failed. Please try again.");
        return;
      }

      try {
        await api.getInstallations();

        if (active) {
          navigate("/github", {
            replace: true,
            state: {
              notice: "GitHub App installation connected successfully.",
            },
          });
        }
      } catch {
        if (active) {
          setMessage("Installation completed, but the account list could not be refreshed.");
        }
      }
    }

    void completeSetup();

    return () => {
      active = false;
    };
  }, [navigate, params]);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-700 border-t-blue-500" />
      <p className="text-sm text-slate-400">{message}</p>
    </div>
  );
}
