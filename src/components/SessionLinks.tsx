import { ButtonLink } from "@/components/ui/Button";
import { getCurrentUser } from "@/lib/auth";

/**
 * Links for visitors who are not signed in. Signed in visitors already have
 * the header and the pages they belong to.
 */
export async function SessionLinks() {
  const user = await getCurrentUser();

  if (user) {
    return null;
  }

  return (
    <div className="flex flex-wrap justify-center gap-3">
      <ButtonLink href="/login" variant="secondary">
        Log in
      </ButtonLink>
      <ButtonLink href="/signup" variant="primary" trailingArrow>
        Sign up
      </ButtonLink>
    </div>
  );
}
