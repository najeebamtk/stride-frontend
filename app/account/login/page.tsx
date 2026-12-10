import { Suspense } from "react";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { LoginForm } from "@/components/account/AuthForms";
import AuthCard from "@/components/account/AuthCard";
import { isSignedIn } from "@/lib/customer";
import { routes } from "@/lib/format";

export const metadata: Metadata = { title: "Sign in" };

/**
 * /account/login?redirect=/cart
 * `redirect` = where to send the shopper after signing in (defaults to /account).
 */
export default function LoginPage({ searchParams }: PageProps<"/account/login">) {
  return (
    <AuthCard title="Sign in" subtitle="Welcome back. Your saved bag is waiting.">
      <Suspense fallback={<div className="h-72 animate-pulse rounded-xl bg-stone-100" />}>
        <LoginContent searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

async function LoginContent({ searchParams }: { searchParams: PageProps<"/account/login">["searchParams"] }) {
  const params = await searchParams;
  const redirectTo = typeof params.redirect === "string" ? params.redirect : routes.account;

  // Already signed in? Skip the form.
  if (await isSignedIn()) redirect(redirectTo.startsWith("/") ? redirectTo : routes.account);

  return (
    <>
      {params.created === "1" && (
        <p className="mb-5 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Your account was created. Please sign in (check your inbox if Magento asked you to confirm your email).
        </p>
      )}
      <LoginForm redirectTo={redirectTo} />
    </>
  );
}
