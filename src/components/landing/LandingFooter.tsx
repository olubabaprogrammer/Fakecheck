const footerLinks = [
  { href: "/verify", label: "Verify" },
  { href: "/report", label: "Report a fake" },
  { href: "/login", label: "Log in" },
  { href: "/signup", label: "Sign up" },
];

export function LandingFooter() {
  return (
    <footer className="landing-footer">
      <div className="landing-footer__inner" data-reveal>
        <div className="landing-footer__brand">
          <p className="landing-footer__wordmark">FakeCheck</p>
          <p className="landing-footer__tagline">
            Check a code in seconds. Know before you buy.
          </p>
          <p className="landing-footer__disclaimer">
            FakeCheck does not replace a pharmacist, a regulator or your own
            judgement.
          </p>
        </div>

        <nav aria-label="Footer" className="landing-footer__nav">
          <ul className="landing-footer__links">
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
