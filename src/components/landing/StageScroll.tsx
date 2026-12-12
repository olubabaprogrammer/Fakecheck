"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { useEffect, useLayoutEffect } from "react";

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const ease = (value: number) => value * value * (3 - 2 * value);

const HEIGHT_THRESHOLD = 650;
const RESIZE_DEBOUNCE = 200;
const HEIGHT_REFRESH_THRESHOLD = 80;

type Mode = "on" | "off";

export function StageScroll() {
  useIsomorphicLayoutEffect(() => {
    const runway = document.querySelector<HTMLElement>("[data-stage-runway]");
    const root = runway?.closest<HTMLElement>(".landing-root");
    const portrait = runway?.querySelector<HTMLElement>(
      "[data-stage-portrait]",
    );
    const product = runway?.querySelector<HTMLElement>("[data-stage-product]");
    const content = runway?.querySelector<HTMLElement>(".hero__content");
    const eyebrow = runway?.querySelector<HTMLElement>(".hero__eyebrow");
    const lead = runway?.querySelector<HTMLElement>(".hero__lead");
    const form = runway?.querySelector<HTMLElement>(".hero__form");
    const links = runway?.querySelector<HTMLElement>(".hero__links");
    const lines = Array.from(
      runway?.querySelectorAll<HTMLElement>("[data-stage-line]") ?? [],
    );

    if (
      !runway ||
      !root ||
      !portrait ||
      !product ||
      !content ||
      !eyebrow ||
      !lead ||
      !form ||
      !links ||
      lines.length === 0
    ) {
      return;
    }

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    const styled = [
      portrait,
      product,
      content,
      eyebrow,
      lead,
      form,
      links,
      ...lines,
    ];

    let mode: Mode | null = null;
    let destroyScene: (() => void) | null = null;
    let resizeTimer: ReturnType<typeof setTimeout> | null = null;
    let lastWidth = window.innerWidth;
    let lastHeight = window.innerHeight;

    const getMode = (): Mode =>
      reducedMotion.matches || window.innerHeight <= HEIGHT_THRESHOLD
        ? "off"
        : "on";

    const teardown = () => {
      destroyScene?.();
      destroyScene = null;
    };

    const build = () => {
      gsap.registerPlugin(ScrollTrigger);
      ScrollTrigger.config({ ignoreMobileResize: true });
      root.classList.add("stage-active");

      let lenis: Lenis | null = null;
      let trigger: ScrollTrigger | null = null;
      let ticker: ((time: number) => void) | null = null;
      let context: ReturnType<typeof gsap.context> | null = null;

      const apply = (progress: number) => {
        const p = clamp(progress / 0.8);
        const wipe = ease(clamp((p - 0.28) / 0.72));
        const inset = 50 * wipe;
        const exit = clamp(p / 0.62);
        const exitEased = ease(exit);

        gsap.set(portrait, {
          clipPath: `inset(${inset}% 0% ${inset}% 0%)`,
          scale: 1.015 + p * 0.065,
          y: -18 * p,
          visibility: wipe >= 1 ? "hidden" : "visible",
        });

        gsap.set(product, { opacity: clamp(p / 0.66) });

        lines.forEach((line, index) => {
          const lineExit = ease(clamp((exit - index * 0.12) / 0.76));

          gsap.set(line, {
            yPercent: -120 * lineExit,
            filter: lineExit > 0 ? `blur(${5 * lineExit}px)` : "none",
          });
        });

        gsap.set([eyebrow, lead, form, links], {
          opacity: 1 - exitEased,
          y: -12 * exitEased,
        });

        gsap.set(content, {
          visibility: exit >= 1 ? "hidden" : "visible",
        });
      };

      context = gsap.context(() => {
        const created = ScrollTrigger.create({
          trigger: runway,
          start: "top top",
          end: "bottom bottom",
          scrub: true,
          onUpdate: (self) => apply(self.progress),
          onRefresh: (self) => apply(self.progress),
        });

        trigger = created;
        apply(created.progress);
      }, root);

      lenis = new Lenis({
        autoRaf: false,
        lerp: 0.085,
        smoothWheel: true,
        syncTouch: false,
        anchors: false,
      });

      lenis.on("scroll", ScrollTrigger.update);
      ticker = (time: number) => {
        lenis?.raf(time * 1000);
      };
      gsap.ticker.add(ticker);
      gsap.ticker.lagSmoothing(0);

      ScrollTrigger.refresh();

      return () => {
        trigger?.kill();
        trigger = null;

        if (ticker) {
          gsap.ticker.remove(ticker);
          ticker = null;
        }

        if (lenis) {
          lenis.off("scroll", ScrollTrigger.update);
          lenis.destroy();
          lenis = null;
        }

        context?.revert();
        context = null;

        root.classList.remove("stage-active");
        styled.forEach((element) => element.removeAttribute("style"));
        document.documentElement.classList.remove(
          "lenis",
          "lenis-smooth",
          "lenis-scrolling",
          "lenis-stopped",
          "lenis-locked",
        );
      };
    };

    const sync = () => {
      const nextMode = getMode();

      if (nextMode === mode) {
        return;
      }

      teardown();
      mode = nextMode;

      if (mode === "on") {
        destroyScene = build();
      }
    };

    const handleResize = () => {
      if (resizeTimer) {
        clearTimeout(resizeTimer);
      }

      resizeTimer = setTimeout(() => {
        const width = window.innerWidth;
        const height = window.innerHeight;
        const widthChanged = width !== lastWidth;
        const heightChanged =
          Math.abs(height - lastHeight) > HEIGHT_REFRESH_THRESHOLD;
        const nextMode = getMode();

        lastWidth = width;
        lastHeight = height;

        if (nextMode !== mode) {
          sync();
          return;
        }

        if (nextMode === "on" && (widthChanged || heightChanged)) {
          ScrollTrigger.refresh();
        }
      }, RESIZE_DEBOUNCE);
    };

    const handleMotionChange = () => {
      sync();
    };

    sync();
    reducedMotion.addEventListener("change", handleMotionChange);
    window.addEventListener("resize", handleResize);

    return () => {
      reducedMotion.removeEventListener("change", handleMotionChange);
      window.removeEventListener("resize", handleResize);

      if (resizeTimer) {
        clearTimeout(resizeTimer);
        resizeTimer = null;
      }

      teardown();
      mode = null;
    };
  }, []);

  return null;
}
