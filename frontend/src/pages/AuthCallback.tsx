import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function AuthCallback() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { refreshUser } = useAuth();

  const [message, setMessage] = useState(
    "Completing GitHub authentication..."
  );

  useEffect(() => {
    let active = true;

    const completeAuthentication = async () => {
      if (searchParams.get("status") !== "success") {
        setMessage("GitHub authentication failed. Please try again.");
        return;
      }

      const user = await refreshUser();

      if (!active) return;

      if (user) {
        navigate("/dashboard", { replace: true });
      } else {
        setMessage(
          "Unable to establish your session. Please sign in again."
        );
      }
    };

    completeAuthentication();

    return () => {
      active = false;
    };
  }, [navigate, refreshUser, searchParams]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-[#090d16]">
      <div className="h-9 w-9 animate-spin rounded-full border-2 border-slate-700 border-t-blue-500" />

      <h2 className="text-sm font-medium text-slate-300">
        {message}
      </h2>
    </div>
  );
}