import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { STOREFRONT_ORIGIN } from "@/lib/site-domains";

export const Route = createFileRoute("/auth")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "SEEZ — অ্যাডমিন সাইন-ইন" },
      { name: "description", content: "SEEZ অ্যাডমিনের নিরাপদ সাইন-ইন।" },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "SEEZ অ্যাডমিন" },
      { property: "og:description", content: "অ্যাডমিন সাইন-ইন" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Auth,
});
function Auth() {
  const navigate = useNavigate();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function signIn(provider: "google" | "lovable") {
    setPending(true);
    setError("");
    try {
      const result = await lovable.auth.signInWithOAuth(provider, {
        redirect_uri: `${window.location.origin}/auth-callback`,
      });
      if (result.error) {
        setError("সাইন-ইন হয়নি। আবার চেষ্টা করুন।");
        return;
      }
      if (result.redirected) return;
      const { data } = await supabase.auth.getUser();
      if (data.user) await navigate({ to: "/admin" });
      else setError("সাইন-ইন সম্পূর্ণ হয়নি। আবার চেষ্টা করুন।");
    } catch {
      setError("সাইন-ইন হয়নি। আবার চেষ্টা করুন।");
    } finally {
      setPending(false);
    }
  }
  return (
    <div className="dark flex min-h-screen items-center justify-center bg-background px-5 text-foreground">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8">
        <p className="text-xs tracking-[0.3em] text-brand">SEEZ / ADMIN</p>
        <h1 className="mt-4 font-display text-3xl font-bold">অ্যাডমিন সাইন-ইন</h1>
        <p className="mt-3 text-muted-foreground">
          আপনার নির্ধারিত অ্যাকাউন্ট দিয়ে প্রবেশ করুন। শুধু অনুমোদিত অ্যাডমিন অর্ডার ও পেজের তথ্য
          দেখতে পারবেন।
        </p>
        <div className="mt-8 space-y-3">
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={() => signIn("google")}
            className="h-12 w-full gap-2.5 border-[#8E918F] bg-[#131314] px-3 text-sm font-medium text-[#E3E3E3] hover:bg-[#131314]/90"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[18px]">
              <path
                fill="#4285F4"
                d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
              />
            </svg>
            Google দিয়ে চালিয়ে যান
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            className="h-12 w-full"
            onClick={() => signIn("lovable")}
          >
            <LovableMark className="size-[18px]" />
            Lovable দিয়ে চালিয়ে যান
          </Button>
        </div>
        {pending && (
          <p role="status" className="mt-4 text-sm">
            সাইন-ইন হচ্ছে…
          </p>
        )}
        {error && (
          <p role="alert" className="mt-4 text-sm text-destructive">
            {error}
          </p>
        )}
        <a href={`${STOREFRONT_ORIGIN}/`} className="mt-6 inline-block text-sm text-brand">
          ← পেজে ফিরে যান
        </a>
      </div>
    </div>
  );
}
