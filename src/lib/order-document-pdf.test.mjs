import { describe, expect, test } from "bun:test";
import { buildAgreementSchedule } from "./order-document-pdf.ts";

describe("agreement service schedule", () => {
  test("lists only the selected services with their service-specific scope and fees", () => {
    const schedule = buildAgreementSchedule(
      [
        { category: "Branding", description: "Logo identity package", amount: 60000 },
        { category: "Training", description: "Staff workshop", amount: 40000 },
      ],
      "Combined engagement",
      100000,
    );

    expect(schedule).toEqual([
      {
        service: "Branding: Logo identity package",
        deliverables: "Identity, campaigns, graphics and marketing materials",
        fee: 60000,
      },
      {
        service: "Training: Staff workshop",
        deliverables: "Training sessions, materials and evaluation",
        fee: 40000,
      },
    ]);
  });
});
