import { LinkRow } from "@/components/ui/LinkRow";

const footerLinks = [
  { href: "/verify", label: "Verify" },
  { href: "/report", label: "Report a fake" },
  { href: "/login", label: "Log in" },
  { href: "/signup", label: "Sign up" },
];

export function LandingFooter() {
  return (
    <footer className="bg-background text-ink">
      <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 md:py-20">
        <div className="grid gap-10 md:grid-cols-[1fr_1.2fr] md:gap-16">
          <div>
            <p className="text-xl font-semibold tracking-tight text-ink">
              FakeCheck
            </p>
            <p className="mt-2.5 max-w-sm text-[15px] leading-relaxed text-muted-text">
              Check a code in seconds. Know before you buy.
            </p>
            <p className="mt-6 text-xs leading-relaxed text-muted-text">
              FakeCheck does not replace a pharmacist, a regulator or your own
              judgement.
            </p>
          </div>

          <nav aria-label="Footer" className="border-t border-border">
            {footerLinks.map((link) => (
              <LinkRow key={link.href} href={link.href} label={link.label} />
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}
