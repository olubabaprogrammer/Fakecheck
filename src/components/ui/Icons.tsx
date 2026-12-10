"use client";

import { Icon } from "@iconify/react";
import arrowRightLinear from "@iconify-icons/solar/arrow-right-linear";
import checkCircleLinear from "@iconify-icons/solar/check-circle-linear";
import closeCircleLinear from "@iconify-icons/solar/close-circle-linear";
import dangerCircleLinear from "@iconify-icons/solar/danger-circle-linear";
import dangerTriangleLinear from "@iconify-icons/solar/danger-triangle-linear";

type IconProps = {
  className?: string;
};

export function ArrowRightIcon({ className = "h-4 w-4" }: IconProps) {
  return <Icon icon={arrowRightLinear} className={className} aria-hidden="true" />;
}

export function CheckCircleIcon({ className = "h-4 w-4" }: IconProps) {
  return <Icon icon={checkCircleLinear} className={className} aria-hidden="true" />;
}

export function AlertTriangleIcon({ className = "h-4 w-4" }: IconProps) {
  return <Icon icon={dangerTriangleLinear} className={className} aria-hidden="true" />;
}

export function AlertCircleIcon({ className = "h-4 w-4" }: IconProps) {
  return <Icon icon={dangerCircleLinear} className={className} aria-hidden="true" />;
}

export function CloseCircleIcon({ className = "h-4 w-4" }: IconProps) {
  return <Icon icon={closeCircleLinear} className={className} aria-hidden="true" />;
}
