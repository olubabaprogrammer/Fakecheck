const footerLinks = [
  { href: "/verify", label: "Verify" },
  { href: "/report", label: "Report a fake" },
  { href: "/login", label: "Log in" },
  { href: "/signup", label: "Sign up" },
];

export function LandingFooter() {
  return (
    <footer>
      <div className="space-y-4">
        <p>FakeCheck</p>
        <p>Check a code in seconds. Know before you buy.</p>
        <p>
          FakeCheck does not replace a pharmacist, a regulator or your own
          judgement.
        </p>

        <nav aria-label="Footer">
          <ul className="space-y-1">
            {footerLinks.map((link) => (
              <li key={link.href}>
                <a href={link.href}>{link.label}</a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
