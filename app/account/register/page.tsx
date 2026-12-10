import { Suspense } from "react";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { RegisterForm } from "@/components/account/AuthForms";
import AuthCard from "@/components/account/AuthCard";
import { isSignedIn } from "@/lib/customer";
import { WELCOME_OFFER } from "@/lib/coupons";
import { routes } from "@/lib/format";

export const metadata: Metadata = { title: "Create an account" };

/** /account/register — creates a Magento customer (createCustomerV2) and signs them in. */
export default function RegisterPage({ searchParams }: PageProps<"/account/register">) {
  return (
    <AuthCard
      title="Create an account"
      subtitle={`Get ${WELCOME_OFFER.percent}% off your first order with code ${WELCOME_OFFER.code}, plus a saved bag and order tracking.`}
    >
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-stone-100" />}>
        <RegisterContent searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

async function RegisterContent({ searchParams }: { searchParams: PageProps<"/account/register">["searchParams"] }) {
  const params = await searchParams;
  const redirectTo = typeof params.redirect === "string" ? params.redirect : routes.account;

  if (await isSignedIn()) redirect(routes.account);

  return <RegisterForm redirectTo={redirectTo} />;
}
