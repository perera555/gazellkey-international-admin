import type { Metadata } from "next";
import PageHeader from "@/components/PageHeader";
import PinSetupForm from "@/components/PinSetupForm";
import { requireStaff } from "@/lib/session";

export const metadata: Metadata = { title: "PIN sign-in" };

// Every staff member: quick PIN sign-in for their own device
export default async function PinPage() {
  const user = await requireStaff();
  return (
    <>
      <PageHeader
        eyebrow="My account"
        title="PIN sign-in"
        description="Sign in to the admin portal with a short PIN on your own computer or phone, instead of typing your email and password every time."
      />
      <PinSetupForm firstName={user.firstName} />
    </>
  );
}
