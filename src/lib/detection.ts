import { CodeStatus, FlagSeverity, FlagType, ScanResult } from "@/generated/prisma/client";

import {
  DEFAULT_CATEGORY,
  isProductCategory,
  type ProductCategory,
} from "@/lib/categories";

export type DetectionThresholds = {
  /** Distinct devices on one claimed code that make it suspicious. */
  multiDeviceSuspiciousDevices: number;
  /** Distinct devices on one claimed code that burn the code. */
  multiDeviceBurnDevices: number;
  /** Two scans from different regions inside this window are a clone. */
  multiRegionWindowMs: number;
  /** Unknown codes needed to call it a spike. */
  notFoundSpikeCount: number;
  /** Window the unknown codes are counted in. */
  notFoundSpikeWindowMs: number;
};

/**
 * All the numbers of the clone detection in one place, per category, so they
 * can be changed (and read) without hunting through the rules.
 *
 * Every category uses the same values for now. A category can get its own
 * numbers later without touching the rules themselves.
 */
export const detectionConfig: Record<ProductCategory, DetectionThresholds> = {
  DRINK: {
    multiDeviceSuspiciousDevices: 2,
    multiDeviceBurnDevices: 3,
    multiRegionWindowMs: 60 * 60 * 1000,
    notFoundSpikeCount: 5,
    notFoundSpikeWindowMs: 60 * 60 * 1000,
  },
  FOOD: {
    multiDeviceSuspiciousDevices: 2,
    multiDeviceBurnDevices: 3,
    multiRegionWindowMs: 60 * 60 * 1000,
    notFoundSpikeCount: 5,
    notFoundSpikeWindowMs: 60 * 60 * 1000,
  },
  DRUG: {
    multiDeviceSuspiciousDevices: 2,
    multiDeviceBurnDevices: 3,
    multiRegionWindowMs: 60 * 60 * 1000,
    notFoundSpikeCount: 5,
    notFoundSpikeWindowMs: 60 * 60 * 1000,
  },
  SUPPLEMENT: {
    multiDeviceSuspiciousDevices: 2,
    multiDeviceBurnDevices: 3,
    multiRegionWindowMs: 60 * 60 * 1000,
    notFoundSpikeCount: 5,
    notFoundSpikeWindowMs: 60 * 60 * 1000,
  },
};

/**
 * The numbers that belong to a category. An unknown category (a code that
 * was not found) falls back to the default one.
 */
export function getDetectionConfig(
  category: string | null | undefined,
): DetectionThresholds {
  if (category && isProductCategory(category)) {
    return detectionConfig[category];
  }
  return detectionConfig[DEFAULT_CATEGORY];
}

export type DetectionScan = {
  deviceId: string;
  region: string | null;
  scannedAt: Date;
};

export type DetectionContext = {
  /** The code that was found, or null when nothing matched. */
  code: { id: string; value: string; status: CodeStatus } | null;
  /** The batch of that code, or null when nothing matched. */
  batch: { id: string; expectedRegion: string; category: string } | null;
  /** The scan that is being judged. */
  scan: DetectionScan;
  /** The scans of this code that came before (any device). */
  previousScans: DetectionScan[];
  /** Unknown code scans of the last hour, used for the spike rule. */
  notFoundScans: { enteredCode: string; region: string | null; scannedAt: Date }[];
  /** The code as it was typed in, after trimming and upper casing. */
  enteredCode: string;
};

export type DetectionFlag = {
  type: FlagType;
  severity: FlagSeverity;
  details: string;
};

export type DetectionOutcome = {
  result: ScanResult;
  flags: DetectionFlag[];
  message: string;
  /** True when the code has to be burned. */
  burnCode: boolean;
};

function sameRegion(a: string | null, b: string | null): boolean {
  if (!a || !b) return false;
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

/**
 * The heart of the clone detection. Pure: it only reads what it is given and
 * never touches the database, so it can be tested on its own.
 */
export function evaluateScan(context: DetectionContext): DetectionOutcome {
  const { code, batch, scan, previousScans, notFoundScans, enteredCode } = context;
  const flags: DetectionFlag[] = [];

  // The numbers of the rules depend on the category of the product.
  const thresholds = getDetectionConfig(batch?.category);

  if (!code || !batch) {
    return notFoundOutcome(enteredCode, scan, notFoundScans, flags, thresholds);
  }

  const scans = [...previousScans, scan].sort(
    (a, b) => a.scannedAt.getTime() - b.scannedAt.getTime(),
  );

  const devices = new Set(scans.map((entry) => entry.deviceId));
  const firstScan = scans[0];
  const firstDevice = firstScan?.deviceId;

  let result: ScanResult;
  let message: string;
  let burnCode = false;

  if (code.status === CodeStatus.BURNED) {
    result = ScanResult.SUSPICIOUS;
    message =
      "This code was burned after suspicious activity. Do not buy this product.";
    flags.push({
      type: FlagType.BURNED,
      severity: FlagSeverity.HIGH,
      details: `Code ${code.value} was already burned.`,
    });
  } else if (code.status === CodeStatus.UNUSED) {
    result = ScanResult.GENUINE;
    message = "Genuine product. This is the first verification of this code.";
  } else if (firstDevice === scan.deviceId) {
    result = ScanResult.GENUINE;
    message = "Genuine product. You already verified this code.";
  } else {
    result = ScanResult.SUSPICIOUS;
    message =
      "This code was already verified by another device. The product may be cloned.";
  }

  // Rule: the same code seen on several devices.
  if (code.status !== CodeStatus.UNUSED) {
    if (devices.size >= thresholds.multiDeviceBurnDevices) {
      result = ScanResult.SUSPICIOUS;
      burnCode = true;
      flags.push({
        type: FlagType.MULTI_DEVICE,
        severity: FlagSeverity.HIGH,
        details: `Code ${code.value} was scanned by ${devices.size} different devices.`,
      });
      flags.push({
        type: FlagType.BURNED,
        severity: FlagSeverity.HIGH,
        details: `Code ${code.value} was burned after ${devices.size} different devices scanned it.`,
      });
      message =
        "This code was scanned by several devices. It was burned and the product may be cloned.";
    } else if (devices.size >= thresholds.multiDeviceSuspiciousDevices) {
      result = ScanResult.SUSPICIOUS;
      flags.push({
        type: FlagType.MULTI_DEVICE,
        severity: FlagSeverity.MEDIUM,
        details: `Code ${code.value} was scanned by ${devices.size} different devices.`,
      });
    }
  }

  // Rule: the same code scanned from two regions within an hour.
  if (hasMultiRegion(scans, thresholds.multiRegionWindowMs)) {
    result = ScanResult.SUSPICIOUS;
    flags.push({
      type: FlagType.MULTI_REGION,
      severity: FlagSeverity.HIGH,
      details: `Code ${code.value} was scanned from different regions within one hour.`,
    });
    message = `${
      message
    } The same code was scanned from different regions within an hour, so it may be cloned.`;
  }

  // Rule: the first scan did not happen in the region the batch is for.
  // This never makes a genuine product suspicious, it only adds a note.
  if (
    firstScan?.region &&
    !sameRegion(firstScan.region, batch.expectedRegion)
  ) {
    flags.push({
      type: FlagType.REGION_MISMATCH,
      severity: FlagSeverity.LOW,
      details: `Code ${code.value} was first scanned in ${firstScan.region}, but the batch is expected in ${batch.expectedRegion}.`,
    });
    message = `${message} Note: this batch is expected in ${batch.expectedRegion}, but the first scan came from ${firstScan.region}.`;
  }

  return { result, flags, message, burnCode };
}

function hasMultiRegion(
  scans: DetectionScan[],
  windowMs: number,
): boolean {
  const withRegion = scans.filter(
    (entry): entry is DetectionScan & { region: string } =>
      entry.region !== null && entry.region !== "",
  );

  for (let i = 0; i < withRegion.length; i++) {
    for (let j = i + 1; j < withRegion.length; j++) {
      const first = withRegion[i];
      const second = withRegion[j];
      if (sameRegion(first.region, second.region)) continue;
      const distance = Math.abs(
        first.scannedAt.getTime() - second.scannedAt.getTime(),
      );
      if (distance <= windowMs) return true;
    }
  }

  return false;
}

function notFoundOutcome(
  enteredCode: string,
  scan: DetectionScan,
  notFoundScans: { enteredCode: string; region: string | null; scannedAt: Date }[],
  flags: DetectionFlag[],
  thresholds: DetectionThresholds,
): DetectionOutcome {
  const windowStart =
    scan.scannedAt.getTime() - thresholds.notFoundSpikeWindowMs;

  const recent = notFoundScans.filter(
    (entry) => entry.scannedAt.getTime() >= windowStart,
  );

  const sameCodeCount = recent.filter(
    (entry) =>
      entry.enteredCode.trim().toUpperCase() ===
      enteredCode.trim().toUpperCase(),
  ).length;

  const sameRegionCount = scan.region
    ? recent.filter((entry) => sameRegion(entry.region, scan.region)).length
    : 0;

  const spikeCount = Math.max(sameCodeCount, sameRegionCount) + 1;

  if (spikeCount >= thresholds.notFoundSpikeCount) {
    flags.push({
      type: FlagType.NOT_FOUND_SPIKE,
      severity: FlagSeverity.MEDIUM,
      details:
        sameCodeCount >= sameRegionCount
          ? `The unknown code ${enteredCode} was tried ${spikeCount} times within an hour.`
          : `Unknown codes were tried ${spikeCount} times in ${scan.region} within an hour.`,
    });
  }

  return {
    result: ScanResult.NOT_FOUND,
    flags,
    message:
      "No product matches this code. It may be fake, mistyped, or the pack may be a copy.",
    burnCode: false,
  };
}
