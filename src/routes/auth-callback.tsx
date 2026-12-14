import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
export const Route = createFileRoute("/auth-callback")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ name: "robots", content: "noindex" }] }),
  component: Callback,
});
function Callback() {
  const navigate = useNavigate();
  const [error, setError] = useState(false);
  useEffect(() => {
    void supabase.auth.getUser().then(({ data }) => {
      if (data.user) void navigate({ to: "/admin", replace: true });
      else setError(true);
    });
  }, [navigate]);
  return (
    <div className="dark flex min-h-screen items-center justify-center bg-background text-foreground">
      {error ? (
        <Link to="/auth">আবার সাইন-ইন করুন</Link>
      ) : (
        <p role="status">সাইন-ইন যাচাই হচ্ছে…</p>
      )}
    </div>
  );
}
