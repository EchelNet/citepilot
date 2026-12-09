import { describe, it, expect } from "vitest";
import { POST as activate } from "@/app/api/subscription/activate/route";
import { POST as webhook } from "@/app/api/webhooks/paypal/route";

describe("Formatly owns subscription changes", () => {
  it("rejects CitePilot activation and PayPal webhook writes", async () => {
    const request = new Request("http://localhost/api/subscription/activate", { method: "POST" });
    expect((await activate(request)).status).toBe(410);
    expect((await webhook(request)).status).toBe(410);
  });
});
