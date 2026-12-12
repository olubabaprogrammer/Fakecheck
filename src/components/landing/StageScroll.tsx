"use client";

import gsap from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { Flip } from "gsap/Flip";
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
const clampSigned = (value: number) => Math.min(1, Math.max(-1, value));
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
    const portraitIntro = runway?.querySelector<HTMLElement>(
      "[data-intro-portrait]",
    );
    const portraitDrift = runway?.querySelector<HTMLElement>(
      "[data-drift-portrait]",
    );
    const product = runway?.querySelector<HTMLElement>("[data-stage-product]");
    const productDrift = runway?.querySelector<HTMLElement>(
      "[data-drift-product]",
    );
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
    const introLines = Array.from(
      runway?.querySelectorAll<HTMLElement>("[data-intro-line]") ?? [],
    );
    const introEyebrow = runway?.querySelector<HTMLElement>(
      "[data-intro-eyebrow]",
    );
    const introLead = runway?.querySelector<HTMLElement>("[data-intro-lead]");
    const introForm = runway?.querySelector<HTMLElement>("[data-intro-form]");
    const introLinks = runway?.querySelector<HTMLElement>("[data-intro-links]");
    const heroImage = runway?.querySelector<HTMLImageElement>(
      ".hero__media img",
    );
    const driftLabels = Array.from(
      runway?.querySelectorAll<HTMLElement>("[data-drift-label]") ?? [],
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
      !portraitIntro ||
      !portraitDrift ||
      !product ||
      !productDrift ||
      !productImage ||
      !explodedImage ||
      !content ||
      !eyebrow ||
      !lead ||
      !form ||
      !links ||
      lines.length === 0 ||
      introLines.length === 0 ||
      !introEyebrow ||
      !introLead ||
      !introForm ||
      !introLinks ||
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

    gsap.registerPlugin(ScrollTrigger, Flip, CustomEase);
    CustomEase.create("reveal", ".19,1,.22,1");

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    const hoverMedia = window.matchMedia("(hover: hover) and (pointer: fine)");
    const revealTargets = Array.from(
      root.querySelectorAll<HTMLElement>("[data-reveal]"),
    );

    const styled = [
      portrait,
      portraitIntro,
      portraitDrift,
      product,
      productDrift,
      productImage,
      explodedImage,
      content,
      eyebrow,
      lead,
      form,
      links,
      ...lines,
      ...introLines,
      introEyebrow,
      introLead,
      introForm,
      introLinks,
      ...driftLabels,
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

      let driftX = 0;
      let driftY = 0;
      let driftScale = 1;

      const layoutLeaders = () => {
        if (!leaders) return;

        const leaderMode = isLeaderLayout();
        const stageWidth = stage.offsetWidth;
        const stageHeight = stage.offsetHeight;
        const svgOffset = offsetWithin(anatomy, stage);
        const stageRect = stage.getBoundingClientRect();
        const activeHeader = document.querySelector<HTMLElement>(
          "[data-site-header]",
        );
        const minTop = activeHeader
          ? Math.max(
              LABEL_EDGE_GAP,
              activeHeader.getBoundingClientRect().bottom -
                stageRect.top +
                LABEL_HEADER_GAP,
            )
          : LABEL_EDGE_GAP;
        const imageOffset = offsetWithin(explodedImage, stage);
        const driftOffset = offsetWithin(productDrift, stage);
        const driftCenterX =
          driftOffset.x + productDrift.offsetWidth / 2 - svgOffset.x;
        const driftCenterY =
          driftOffset.y + productDrift.offsetHeight / 2 - svgOffset.y;
        const driftTranslateX = driftX * 13;
        const driftTranslateY = driftY * 9;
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
          const baseAnchorX =
            imageX - svgOffset.x + part.anchor.x * renderedWidth;
          const baseAnchorY =
            imageY - svgOffset.y + part.anchor.y * renderedHeight;
          const anchorX =
            driftCenterX +
            driftTranslateX +
            driftScale * (baseAnchorX - driftCenterX);
          const anchorY =
            driftCenterY +
            driftTranslateY +
            driftScale * (baseAnchorY - driftCenterY);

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

      let activeHeader: HTMLElement | null = null;
      let headerTargets: HTMLElement[] = [];
      let headerFlip: ReturnType<typeof Flip.from> | null = null;
      let headerTarget: boolean | null = null;
      let headerStarted = false;
      let headerObserver: MutationObserver | null = null;

      const clearHeaderTransforms = () => {
        if (headerTargets.length > 0) {
          gsap.set(headerTargets, { clearProps: "transform" });
        }
      };

      const setHeaderCompact = (compact: boolean, animate: boolean) => {
        if (!activeHeader) return;

        const current = activeHeader.hasAttribute("data-compact");
        if (current === compact) {
          headerTarget = null;
          return;
        }

        headerTarget = compact;

        if (!animate) {
          headerFlip?.kill();
          headerFlip = null;
          clearHeaderTransforms();
          if (compact) {
            activeHeader.setAttribute("data-compact", "");
          } else {
            activeHeader.removeAttribute("data-compact");
          }
          headerTarget = null;
          return;
        }

        if (headerFlip?.isActive()) return;

        const state = Flip.getState(headerTargets);
        const header = activeHeader;

        if (compact) {
          header.setAttribute("data-compact", "");
        } else {
          header.removeAttribute("data-compact");
        }

        headerTarget = null;
        headerFlip = Flip.from(state, {
          duration: 0.6,
          ease: "power3.inOut",
          onComplete: () => {
            clearHeaderTransforms();
            headerFlip = null;
            const next = headerTarget;
            headerTarget = null;

            if (next !== null && next !== header.hasAttribute("data-compact")) {
              setHeaderCompact(next, true);
            }
          },
        });
      };

      const syncHeader = (animate: boolean) => {
        if (!activeHeader) return;

        const compact =
          window.innerWidth <= 700 ||
          window.scrollY > window.innerHeight * 0.04;

        setHeaderCompact(compact, animate && window.innerWidth > 700);
      };

      const handleHeaderScroll = () => {
        syncHeader(headerStarted);
      };

      const handleHeaderResize = () => {
        syncHeader(false);
      };

      const detachHeader = () => {
        window.removeEventListener("scroll", handleHeaderScroll);
        window.removeEventListener("resize", handleHeaderResize);
        headerFlip?.kill();
        headerFlip = null;
        headerTarget = null;

        if (activeHeader) {
          clearHeaderTransforms();
          activeHeader.removeAttribute("data-compact");
        }

        activeHeader = null;
        headerTargets = [];
        headerStarted = false;
      };

      const attachHeader = (element: HTMLElement) => {
        if (activeHeader === element) return;

        detachHeader();
        activeHeader = element;
        headerTargets = [element, ...Array.from(element.querySelectorAll<HTMLElement>("*"))];
        syncHeader(false);
        headerStarted = true;
        window.addEventListener("scroll", handleHeaderScroll, { passive: true });
        window.addEventListener("resize", handleHeaderResize);
      };

      const findHeader = () => {
        const element = document.querySelector<HTMLElement>(
          "[data-site-header]",
        );

        if (!element) return;

        attachHeader(element);
        headerObserver?.disconnect();
        headerObserver = null;
      };

      findHeader();

      if (!activeHeader && typeof MutationObserver !== "undefined") {
        headerObserver = new MutationObserver(() => {
          if (!activeHeader) {
            findHeader();
          }
        });
        headerObserver.observe(document.body, {
          childList: true,
          subtree: true,
        });
      }

      let pointerTargetX = 0;
      let pointerTargetY = 0;
      let pointerX = 0;
      let pointerY = 0;
      let driftRendered = false;
      let lastTickerTime: number | null = null;

      const applyPointerDrift = (x: number, y: number, scale: number) => {
        const active = Math.abs(x) > 0.0005 || Math.abs(y) > 0.0005;

        if (active) {
          if (productDrift) {
            productDrift.style.transform = `translate3d(${13 * x}px, ${
              9 * y
            }px, 0) scale(${scale})`;
          }

          if (portraitDrift) {
            portraitDrift.style.transform = `translate3d(${8 * x}px, ${
              5 * y
            }px, 0)`;
          }

          driftLabels.forEach((element) => {
            element.style.transform = `translate3d(${-3 * x}px, ${
              -2 * y
            }px, 0)`;
          });

          driftRendered = true;
        } else if (driftRendered) {
          if (productDrift) {
            productDrift.style.removeProperty("transform");
          }

          if (portraitDrift) {
            portraitDrift.style.removeProperty("transform");
          }

          driftLabels.forEach((element) => {
            element.style.removeProperty("transform");
          });

          driftRendered = false;
        }

        driftX = x;
        driftY = y;
        driftScale = scale;

        return active;
      };

      const resetPointerTarget = () => {
        pointerTargetX = 0;
        pointerTargetY = 0;
      };

      const handlePointerMove = (event: PointerEvent) => {
        if (!isLeaderLayout()) return;

        pointerTargetX = clampSigned(
          (event.clientX / window.innerWidth) * 2 - 1,
        );
        pointerTargetY = clampSigned(
          (event.clientY / window.innerHeight) * 2 - 1,
        );
      };

      const handlePointerOut = (event: PointerEvent) => {
        if (!event.relatedTarget) {
          resetPointerTarget();
        }
      };

      const handlePointerBlur = () => {
        resetPointerTarget();
      };

      const driftPointerEnabled = hoverMedia.matches;

      if (driftPointerEnabled) {
        window.addEventListener("pointermove", handlePointerMove, {
          passive: true,
        });
        window.addEventListener("pointerout", handlePointerOut, {
          passive: true,
        });
        window.addEventListener("blur", handlePointerBlur);
      }

      const updateDrift = (time: number) => {
        const delta = lastTickerTime === null ? 0 : Math.max(0, time - lastTickerTime);
        lastTickerTime = time;

        if (!hoverMedia.matches || !isLeaderLayout()) {
          const wasRendered = driftRendered;
          pointerX = 0;
          pointerY = 0;
          pointerTargetX = 0;
          pointerTargetY = 0;
          applyPointerDrift(0, 0, 1);

          if (wasRendered) {
            layoutLeaders();
          }

          return;
        }

        const damping = 1 - Math.exp(-delta / 0.32);
        pointerX += (pointerTargetX - pointerX) * damping;
        pointerY += (pointerTargetY - pointerY) * damping;

        if (Math.abs(pointerX) < 0.0005) pointerX = 0;
        if (Math.abs(pointerY) < 0.0005) pointerY = 0;

        const scale =
          1 + 0.02 * Math.min(1, Math.hypot(pointerX, pointerY));
        const wasRendered = driftRendered;
        const active = applyPointerDrift(pointerX, pointerY, scale);

        if (active || wasRendered) {
          layoutLeaders();
        }
      };

      let introTimeline: ReturnType<typeof gsap.timeline> | null = null;
      let introRemoveListeners: (() => void) | null = null;
      let introCancelled = false;
      let introStarted = false;
      const introTargets = [
        portraitIntro,
        ...introLines,
        introEyebrow,
        introLead,
        introForm,
        introLinks,
      ];

      const clearIntroStyles = () => {
        gsap.set(introTargets, {
          clearProps: "opacity,transform,filter,clipPath",
        });
      };

      const removeIntroPending = () => {
        document.documentElement.classList.remove("intro-pending");
      };

      const stopIntroListeners = () => {
        introRemoveListeners?.();
        introRemoveListeners = null;
      };

      const completeIntro = () => {
        stopIntroListeners();
        removeIntroPending();
        clearIntroStyles();
        introTimeline = null;
      };

      const cancelIntro = () => {
        if (introCancelled) return;
        console.log("[fc-intro] cancel", {
          y: window.scrollY,
          timeline: Boolean(introTimeline),
        });

        introCancelled = true;
        stopIntroListeners();
        removeIntroPending();

        const timeline = introTimeline;
        introTimeline = null;

        if (timeline) {
          timeline.progress(1);
          timeline.kill();
        } else {
          clearIntroStyles();
        }
      };

      const cleanupIntro = () => {
        console.log("[fc-intro] cleanup", {
          started: introStarted,
          pending: document.documentElement.classList.contains("intro-pending"),
          reduced: reducedMotion.matches,
          height: window.innerHeight,
        });
        introCancelled = true;
        stopIntroListeners();

        const timeline = introTimeline;
        introTimeline = null;
        timeline?.kill();

        if (
          introStarted ||
          reducedMotion.matches ||
          window.innerHeight <= HEIGHT_THRESHOLD
        ) {
          removeIntroPending();
        }

        clearIntroStyles();
      };

      const startIntro = async () => {
        const html = document.documentElement;
        console.log("[fc-intro] start check", JSON.stringify({
          pending: html.classList.contains("intro-pending"),
          now: Math.round(performance.now()),
          deadline: html.dataset.introDeadline,
          y: window.scrollY,
          hash: window.location.hash,
          reduced: reducedMotion.matches,
          height: window.innerHeight,
        }));
        if (!html.classList.contains("intro-pending")) return;

        if (
          window.scrollY !== 0 ||
          window.location.hash ||
          reducedMotion.matches ||
          window.innerHeight <= HEIGHT_THRESHOLD
        ) {
          console.log("[fc-intro] early remove");
          removeIntroPending();
          return;
        }

        introCancelled = false;

        const scrollKeys = new Set([
          "ArrowDown",
          "ArrowUp",
          "PageDown",
          "PageUp",
          "Home",
          "End",
          " ",
        ]);

        const onKeyDown = (event: KeyboardEvent) => {
          if (!scrollKeys.has(event.key)) return;

          const target = event.target;
          if (
            target instanceof HTMLElement &&
            target.closest("input, textarea, select, [contenteditable='true']")
          ) {
            return;
          }

          cancelIntro();
        };

        const onScroll = () => {
          if (window.scrollY !== 0) {
            cancelIntro();
          }
        };
        const onWheel = () => cancelIntro();
        const onTouch = () => cancelIntro();

        window.addEventListener("keydown", onKeyDown);
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("wheel", onWheel, { passive: true });
        window.addEventListener("touchstart", onTouch, { passive: true });

        introRemoveListeners = () => {
          window.removeEventListener("keydown", onKeyDown);
          window.removeEventListener("scroll", onScroll);
          window.removeEventListener("wheel", onWheel);
          window.removeEventListener("touchstart", onTouch);
        };

        const deadline =
          Number(html.dataset.introDeadline) || performance.now() + 4000;
        const remaining = deadline - performance.now();

        console.log("[fc-intro] gate deadline remaining", Math.round(remaining));
        if (remaining <= 0) {
          console.log("[fc-intro] deadline expired before gate");
          stopIntroListeners();
          removeIntroPending();
          return;
        }

        let timeoutId: ReturnType<typeof setTimeout> | null = null;
        const timeout = new Promise<boolean>((resolve) => {
          timeoutId = setTimeout(() => resolve(false), remaining);
        });
        const fontsReady = document.fonts?.ready ?? Promise.resolve();
        const imageReady = heroImage?.decode
          ? heroImage.decode().catch(() => undefined)
          : Promise.resolve();
        const ready = await Promise.race([
          Promise.all([fontsReady, imageReady]).then(() => true),
          timeout,
        ]);

        if (timeoutId) {
          clearTimeout(timeoutId);
        }

        console.log("[fc-intro] gate resolved", JSON.stringify({
          ready,
          cancelled: introCancelled,
          pending: html.classList.contains("intro-pending"),
          y: window.scrollY,
          reduced: reducedMotion.matches,
        }));
        if (introCancelled) {
          stopIntroListeners();
          clearIntroStyles();
          return;
        }

        if (
          !html.classList.contains("intro-pending") ||
          window.scrollY !== 0 ||
          reducedMotion.matches
        ) {
          stopIntroListeners();
          removeIntroPending();
          clearIntroStyles();
          return;
        }

        if (!ready) {
          console.log("[fc-intro] gate timeout");
          stopIntroListeners();
          removeIntroPending();
          clearIntroStyles();
          return;
        }

        const timeline = gsap.timeline({
          defaults: { ease: "reveal" },
          onComplete: completeIntro,
        });

        timeline
          .fromTo(
            portraitIntro,
            {
              clipPath: "inset(44% 0 44% 0)",
              opacity: 0.35,
            },
            {
              clipPath: "inset(0% 0 0% 0)",
              opacity: 1,
              duration: 2.2,
            },
            0,
          )
          .fromTo(
            introLines,
            {
              yPercent: 115,
              filter: "blur(12px)",
              opacity: 0.15,
            },
            {
              yPercent: 0,
              filter: "blur(0px)",
              opacity: 1,
              duration: 2,
              stagger: 0.12,
            },
            0.3,
          )
          .fromTo(
            introLead,
            { y: 14, opacity: 0.2 },
            { y: 0, opacity: 1, duration: 1.1 },
            1.05,
          )
          .fromTo(
            [introEyebrow, introForm, introLinks],
            { y: 10, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.65,
              stagger: 0.05,
            },
            1.65,
          )
          .to({ value: 0 }, { value: 1, duration: 0.25 }, 2.4);

        console.log("[fc-intro] starting timeline");
        timeline.progress(0);
        introTimeline = timeline;
        introStarted = true;

        try {
          sessionStorage.setItem("fc-intro-seen", "1");
        } catch {}

        html.classList.remove("intro-pending");
        timeline.play(0);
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
        updateDrift(time);
        lenis?.raf(time * 1000);
      };
      gsap.ticker.add(ticker);
      gsap.ticker.lagSmoothing(0);

      ScrollTrigger.refresh();
      void startIntro();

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

        cleanupIntro();

        headerObserver?.disconnect();
        headerObserver = null;
        detachHeader();

        if (driftPointerEnabled) {
          window.removeEventListener("pointermove", handlePointerMove);
          window.removeEventListener("pointerout", handlePointerOut);
          window.removeEventListener("blur", handlePointerBlur);
        }

        applyPointerDrift(0, 0, 1);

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
