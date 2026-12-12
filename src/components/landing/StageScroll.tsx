"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { useEffect, useLayoutEffect } from "react";

import {
  ANATOMY_PARTS,
  ANATOMY_TIMING,
  EXPLODED_SIZE,
  LABEL_EDGE_GAP,
  LABEL_HEADER_GAP,
  LABEL_REVEAL,
  LABEL_RISE,
  LEADER_ELBOW_MIN,
  LEADER_ELBOW_RATIO,
  LEADER_MODE,
} from "./anatomyConfig";

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const smoothstep = (value: number) => value * value * (3 - 2 * value);
const ease = smoothstep;

const HEIGHT_THRESHOLD = 700;
const RESIZE_DEBOUNCE = 200;
const HEIGHT_REFRESH_THRESHOLD = 80;

type Mode = "on" | "off";

const offsetWithin = (element: HTMLElement, ancestor: HTMLElement) => {
  let x = 0;
  let y = 0;
  let node: HTMLElement | null = element;

  while (node && node !== ancestor) {
    x += node.offsetLeft;
    y += node.offsetTop;
    node = node.offsetParent as HTMLElement | null;
  }

  return { x, y };
};

export function StageScroll() {
  useIsomorphicLayoutEffect(() => {
    const runway = document.querySelector<HTMLElement>("[data-stage-runway]");
    const root = runway?.closest<HTMLElement>(".landing-root");
    const stage = runway?.querySelector<HTMLElement>("[data-stage]");
    const portrait = runway?.querySelector<HTMLElement>(
      "[data-stage-portrait]",
    );
    const product = runway?.querySelector<HTMLElement>("[data-stage-product]");
    const productImage = runway?.querySelector<HTMLElement>(
      '[data-product-image="product"]',
    );
    const explodedImage = runway?.querySelector<HTMLElement>(
      '[data-product-image="exploded"]',
    );
    const content = runway?.querySelector<HTMLElement>(".hero__content");
    const eyebrow = runway?.querySelector<HTMLElement>(".hero__eyebrow");
    const lead = runway?.querySelector<HTMLElement>(".hero__lead");
    const form = runway?.querySelector<HTMLElement>(".hero__form");
    const links = runway?.querySelector<HTMLElement>(".hero__links");
    const lines = Array.from(
      runway?.querySelectorAll<HTMLElement>("[data-stage-line]") ?? [],
    );
    const anatomy = runway?.querySelector<HTMLElement>("[data-anatomy]");
    const intro = runway?.querySelector<HTMLElement>("[data-anatomy-intro]");
    const title = runway?.querySelector<HTMLElement>("[data-anatomy-title]");
    const titleLines = Array.from(
      runway?.querySelectorAll<HTMLElement>("[data-anatomy-title-line]") ?? [],
    );
    const leaders = runway?.querySelector<SVGSVGElement>(
      "[data-anatomy-leaders]",
    );
    const labelItems = ANATOMY_PARTS.map((part) => ({
      part,
      element: runway?.querySelector<HTMLElement>(
        `[data-anatomy-item="${part.id}"]`,
      ),
    }));
    const leaderParts = ANATOMY_PARTS.map((part) => ({
      part,
      path: runway?.querySelector<SVGPathElement>(
        `[data-leader-path="${part.id}"]`,
      ),
      dot: runway?.querySelector<SVGCircleElement>(
        `[data-leader-dot="${part.id}"]`,
      ),
      ring: runway?.querySelector<SVGCircleElement>(
        `[data-leader-ring="${part.id}"]`,
      ),
    }));

    if (
      !runway ||
      !root ||
      !stage ||
      !portrait ||
      !product ||
      !productImage ||
      !explodedImage ||
      !content ||
      !eyebrow ||
      !lead ||
      !form ||
      !links ||
      lines.length === 0 ||
      !anatomy ||
      !intro ||
      !title ||
      titleLines.length === 0 ||
      !leaders ||
      labelItems.some((item) => !item.element) ||
      leaderParts.some((item) => !item.path || !item.dot || !item.ring)
    ) {
      return;
    }

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    const revealTargets = Array.from(
      root.querySelectorAll<HTMLElement>("[data-reveal]"),
    );

    const styled = [
      portrait,
      product,
      productImage,
      explodedImage,
      content,
      eyebrow,
      lead,
      form,
      links,
      ...lines,
      intro,
      title,
      ...titleLines,
      ...labelItems.flatMap((item) => (item.element ? [item.element] : [])),
      ...leaderParts.flatMap((item) =>
        item.path && item.dot && item.ring
          ? [item.path, item.dot, item.ring]
          : [],
      ),
      ...revealTargets,
    ];

    let mode: Mode | null = null;
    let destroyScene: (() => void) | null = null;
    let resizeTimer: ReturnType<typeof setTimeout> | null = null;
    let lastWidth = window.innerWidth;
    let lastHeight = window.innerHeight;
    let lastLeaderMode =
      window.innerWidth >= LEADER_MODE.minWidth &&
      window.innerWidth / window.innerHeight >= LEADER_MODE.minAspectRatio;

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

      const isPhone = () => window.innerWidth <= 700;
      const isLeaderLayout = () =>
        window.innerWidth >= LEADER_MODE.minWidth &&
        window.innerWidth / window.innerHeight >=
          LEADER_MODE.minAspectRatio;
      const getTiming = () =>
        isPhone() ? ANATOMY_TIMING.phone : ANATOMY_TIMING.desktop;

      let lenis: Lenis | null = null;
      let trigger: ScrollTrigger | null = null;
      let ticker: ((time: number) => void) | null = null;
      let context: ReturnType<typeof gsap.context> | null = null;
      let revealTriggers: ScrollTrigger[] = [];
      let disposed = false;
      const revealTweens: ReturnType<typeof gsap.to>[] = [];

      const layoutLeaders = () => {
        if (!leaders) return;

        const leaderMode = isLeaderLayout();
        const stageWidth = stage.offsetWidth;
        const stageHeight = stage.offsetHeight;
        const svgOffset = offsetWithin(anatomy, stage);
        const stageRect = stage.getBoundingClientRect();
        const header = document.querySelector<HTMLElement>(
          "[data-site-header]",
        );
        const minTop = header
          ? Math.max(
              LABEL_EDGE_GAP,
              header.getBoundingClientRect().bottom -
                stageRect.top +
                LABEL_HEADER_GAP,
            )
          : LABEL_EDGE_GAP;
        const imageOffset = offsetWithin(explodedImage, stage);
        const imageWidth = explodedImage.offsetWidth;
        const imageHeight = explodedImage.offsetHeight;
        const imageScale = Math.min(
          imageWidth / EXPLODED_SIZE.width,
          imageHeight / EXPLODED_SIZE.height,
        );
        const renderedWidth = EXPLODED_SIZE.width * imageScale;
        const renderedHeight = EXPLODED_SIZE.height * imageScale;
        const imageX = imageOffset.x + (imageWidth - renderedWidth) / 2;
        const imageY = imageOffset.y + (imageHeight - renderedHeight) / 2;

        labelItems.forEach(({ part, element }) => {
          if (!element) return;

          if (!leaderMode) {
            element.style.removeProperty("left");
            element.style.removeProperty("top");
            return;
          }

          const width = element.offsetWidth;
          const height = element.offsetHeight;
          const x = Math.min(
            stageWidth - width - LABEL_EDGE_GAP,
            Math.max(LABEL_EDGE_GAP, part.label.x * stageWidth),
          );
          const y = Math.min(
            stageHeight - height - LABEL_EDGE_GAP,
            Math.max(minTop, part.label.y * stageHeight),
          );

          element.style.left = `${x}px`;
          element.style.top = `${y}px`;
        });

        leaderParts.forEach(({ part, path, dot, ring }) => {
          if (!path || !dot || !ring) return;

          if (!leaderMode) {
            path.setAttribute("d", "");
            return;
          }

          const item = labelItems.find((entry) => entry.part.id === part.id);
          if (!item?.element) return;

          const labelX = item.element.offsetLeft;
          const labelY = item.element.offsetTop;
          const labelWidth = item.element.offsetWidth;
          const labelHeight = item.element.offsetHeight;
          const anchorX =
            imageX - svgOffset.x + part.anchor.x * renderedWidth;
          const anchorY =
            imageY - svgOffset.y + part.anchor.y * renderedHeight;

          let startX = labelX;
          let startY = labelY;
          let elbowX = labelX;
          let elbowY = labelY;

          if (part.label.attach === "left") {
            startY = labelY + labelHeight / 2;
            elbowY = startY;
            elbowX =
              startX -
              Math.max(
                LEADER_ELBOW_MIN,
                Math.abs(startX - anchorX) * LEADER_ELBOW_RATIO,
              );
          } else if (part.label.attach === "right") {
            startX = labelX + labelWidth;
            startY = labelY + labelHeight / 2;
            elbowY = startY;
            elbowX =
              startX +
              Math.max(
                LEADER_ELBOW_MIN,
                Math.abs(anchorX - startX) * LEADER_ELBOW_RATIO,
              );
          } else if (part.label.attach === "top") {
            startX = labelX + labelWidth / 2;
            elbowX = startX;
            elbowY =
              startY -
              Math.max(
                LEADER_ELBOW_MIN,
                Math.abs(startY - anchorY) * LEADER_ELBOW_RATIO,
              );
          } else {
            startX = labelX + labelWidth / 2;
            startY = labelY + labelHeight;
            elbowX = startX;
            elbowY =
              startY +
              Math.max(
                LEADER_ELBOW_MIN,
                Math.abs(anchorY - startY) * LEADER_ELBOW_RATIO,
              );
          }

          path.setAttribute(
            "d",
            `M ${startX} ${startY} L ${elbowX} ${elbowY} L ${anchorX} ${anchorY}`,
          );
          dot.setAttribute("cx", `${anchorX}`);
          dot.setAttribute("cy", `${anchorY}`);
          ring.setAttribute("cx", `${anchorX}`);
          ring.setAttribute("cy", `${anchorY}`);
        });
      };

      const apply = (progress: number) => {
        const timing = getTiming();
        const phone = isPhone();
        const s = progress * timing.scrollEnd;
        const p = clamp(s / timing.shutterEnd);
        const wipe = ease(clamp((p - 0.28) / 0.72));
        const inset = 50 * wipe;
        const exit = clamp(p / 0.62);
        const exitEased = ease(exit);
        const sep = smoothstep(
          clamp(
            (s - timing.dissolveStart) /
              (timing.dissolveEnd - timing.dissolveStart),
          ),
        );
        const layerOpacity = clamp(p / 0.66);
        const titleIn = ease(
          clamp(
            (s - timing.titleInStart) /
              (timing.titleInEnd - timing.titleInStart),
          ),
        );
        const titleOut = ease(
          clamp(
            (s - timing.titleOutStart) /
              (timing.titleOutEnd - timing.titleOutStart),
          ),
        );
        const labelVis = clamp(
          (s - timing.labelStart) / (timing.labelEnd - timing.labelStart),
        );

        gsap.set(portrait, {
          clipPath: `inset(${inset}% 0% ${inset}% 0%)`,
          scale: 1.015 + p * 0.065,
          y: -18 * p,
          visibility: wipe >= 1 ? "hidden" : "visible",
        });

        gsap.set(product, { opacity: layerOpacity });
        gsap.set(productImage, {
          opacity: 1 - sep,
          scale: 1 + sep * 0.03,
          visibility: sep >= 1 ? "hidden" : "visible",
        });
        gsap.set(explodedImage, {
          opacity: sep,
          scale: sep >= 1 ? 1 : 0.97 + sep * 0.03,
          visibility: sep <= 0 ? "hidden" : "visible",
        });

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

        gsap.set(title, {
          opacity: 0.2 + titleIn * 0.8,
          visibility: titleOut >= 1 ? "hidden" : "visible",
        });

        titleLines.forEach((line) => {
          gsap.set(line, {
            yPercent: 115 * (1 - titleIn) - 120 * titleOut,
            filter: `blur(${8 * (1 - titleIn) + 3 * titleOut}px)`,
          });
        });

        gsap.set(intro, { opacity: labelVis });

        labelItems.forEach(({ element }, index) => {
          if (!element) return;

          const reveal = clamp(
            (labelVis - index * LABEL_REVEAL.stagger) / LABEL_REVEAL.duration,
          );

          gsap.set(element, {
            opacity: reveal,
            y: (1 - reveal) * (phone ? LABEL_RISE.phone : LABEL_RISE.desktop),
          });
        });

        leaderParts.forEach(({ path, dot, ring }, index) => {
          if (!path || !dot || !ring) return;

          const reveal = clamp(
            (labelVis - index * LABEL_REVEAL.stagger) / LABEL_REVEAL.duration,
          );

          path.style.strokeDashoffset = `${1 - reveal}`;
          gsap.set([dot, ring], { opacity: reveal });
        });
      };

      layoutLeaders();

      context = gsap.context(() => {
        const created = ScrollTrigger.create({
          trigger: runway,
          start: "top top",
          end: "bottom bottom",
          scrub: true,
          onUpdate: (self) => apply(self.progress),
          onRefresh: (self) => {
            layoutLeaders();
            apply(self.progress);
          },
        });

        trigger = created;
        apply(created.progress);

        if (!reducedMotion.matches) {
          const offscreenTargets = revealTargets.filter(
            (element) => element.getBoundingClientRect().top >= window.innerHeight,
          );

          if (offscreenTargets.length > 0) {
            gsap.set(offscreenTargets, { opacity: 0, y: 24 });
            revealTriggers = ScrollTrigger.batch(offscreenTargets, {
              start: "top 88%",
              once: true,
              onEnter: (batch) => {
                revealTweens.push(
                  gsap.to(batch, {
                    opacity: 1,
                    y: 0,
                    duration: 0.8,
                    ease: "power3.out",
                    overwrite: true,
                  }),
                );
              },
            });
          }
        }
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

      document.fonts?.ready.then(() => {
        if (disposed) return;
        layoutLeaders();
        ScrollTrigger.refresh();
      });

      return () => {
        disposed = true;
        trigger?.kill();
        trigger = null;

        revealTriggers.forEach((revealTrigger) => revealTrigger.kill());
        revealTriggers = [];
        revealTweens.forEach((revealTween) => revealTween.kill());
        revealTweens.length = 0;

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
        const leaderMode =
          width >= LEADER_MODE.minWidth &&
          width / height >= LEADER_MODE.minAspectRatio;
        const leaderModeChanged = leaderMode !== lastLeaderMode;
        const nextMode = getMode();

        lastWidth = width;
        lastHeight = height;
        lastLeaderMode = leaderMode;

        if (nextMode !== mode) {
          sync();
          return;
        }

        if (
          nextMode === "on" &&
          (widthChanged || heightChanged || leaderModeChanged)
        ) {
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
