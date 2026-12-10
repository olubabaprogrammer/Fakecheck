export function LandingStyles() {
  return (
    <style>{`
      @keyframes fc-rise {
        from {
          opacity: 0;
          transform: translateY(10px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }

      @keyframes fc-fade {
        from {
          opacity: 0;
          transform: translateY(4px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }

      @keyframes fc-scan {
        0%,
        100% {
          transform: translateY(-2px);
          opacity: 0.25;
        }
        50% {
          transform: translateY(64px);
          opacity: 0.9;
        }
      }

      @media (prefers-reduced-motion: no-preference) {
        .fc-rise {
          animation: fc-rise 0.6s cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        .fc-rise-1 {
          animation-delay: 60ms;
        }

        .fc-rise-2 {
          animation-delay: 120ms;
        }

        .fc-rise-3 {
          animation-delay: 180ms;
        }

        .fc-fade {
          animation: fc-fade 0.35s ease both;
        }

        .fc-scan {
          animation: fc-scan 3.4s ease-in-out infinite;
        }
      }
    `}</style>
  );
}
