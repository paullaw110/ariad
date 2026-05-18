import { expect, test, type Page } from "@playwright/test";

const OUTCOME_ID = "enterprise-data-migration";
const COMPLETED_OUTCOME_ID = "ai-ml-platform-deployment";

const ROUTES = [
  "/",
  `/outcomes/${OUTCOME_ID}`,
  `/outcomes/${OUTCOME_ID}/summary`,
  `/outcomes/${OUTCOME_ID}/discovery`,
  `/outcomes/${OUTCOME_ID}/discovery/gap`,
  `/outcomes/${OUTCOME_ID}/discovery/technology`,
  `/outcomes/${OUTCOME_ID}/discovery/data`,
  `/outcomes/${OUTCOME_ID}/discovery/process`,
  `/outcomes/${OUTCOME_ID}/discovery/people`,
  `/outcomes/${OUTCOME_ID}/discovery/governance`,
  `/outcomes/${OUTCOME_ID}/discovery/connectors`,
  `/outcomes/${OUTCOME_ID}/orchestrate`,
  `/outcomes/${OUTCOME_ID}/automate`,
  `/outcomes/${OUTCOME_ID}/testing`,
  `/outcomes/${OUTCOME_ID}/plan`,
];

const REDIRECTS: Array<{ from: string; toContains: string }> = [
  { from: `/outcomes/${OUTCOME_ID}/activity`, toContains: `/outcomes/${OUTCOME_ID}` },
  { from: `/outcomes/${OUTCOME_ID}/collaboration`, toContains: `/outcomes/${OUTCOME_ID}` },
  { from: `/outcomes/${OUTCOME_ID}/transformation`, toContains: `/outcomes/${OUTCOME_ID}/plan` },
  { from: `/outcomes/${OUTCOME_ID}/gap`, toContains: `/outcomes/${OUTCOME_ID}/discovery/gap` },
  { from: `/outcomes/${OUTCOME_ID}/discovery?tab=gap`, toContains: `/outcomes/${OUTCOME_ID}/discovery/gap` },
  { from: `/outcomes/${OUTCOME_ID}/discovery?tab=connectors`, toContains: `/outcomes/${OUTCOME_ID}/discovery/connectors` },
];

const consoleErrors: Array<{ url: string; text: string }> = [];

function watchConsole(page: Page, url: string) {
  page.on("pageerror", (e) => {
    consoleErrors.push({ url, text: `pageerror: ${e.message}` });
  });
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      const text = msg.text();
      if (!text.includes("Failed to load resource") && !text.includes("favicon")) {
        consoleErrors.push({ url, text });
      }
    }
  });
}

test.describe("Routing", () => {
  for (const route of ROUTES) {
    test(`200 ${route}`, async ({ page }) => {
      watchConsole(page, route);
      const res = await page.goto(route);
      expect(res?.status(), `status for ${route}`).toBeLessThan(400);
    });
  }

  for (const r of REDIRECTS) {
    test(`redirect ${r.from} → ${r.toContains}`, async ({ page }) => {
      watchConsole(page, r.from);
      await page.goto(r.from);
      expect(page.url(), `final url for ${r.from}`).toContain(r.toContains);
    });
  }

  test("invalid outcome 404", async ({ page }) => {
    const res = await page.goto("/outcomes/no-such-outcome");
    expect(res?.status()).toBe(404);
  });

  test("invalid dimension 404", async ({ page }) => {
    const res = await page.goto(`/outcomes/${OUTCOME_ID}/discovery/not-a-real-dim`);
    expect(res?.status()).toBe(404);
  });
});

test.describe("Outcomes list", () => {
  test("renders 5 outcomes with derived columns", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("h1")).toContainText("Outcomes");
    const rows = page.locator("table tbody tr");
    await expect(rows).toHaveCount(5);

    for (const header of ["Outcome", "Status", "Priority", "Owner", "Team", "Progress", "Updated"]) {
      await expect(page.locator("table thead th", { hasText: header })).toBeVisible();
    }

    await expect(page.getByText("Enterprise Data Migration").first()).toBeVisible();
    await expect(page.getByText("AI/ML Platform Deployment").first()).toBeVisible();
    await expect(page.getByText("Completed").first()).toBeVisible();
    await expect(page.getByText("Active").first()).toBeVisible();
    await expect(page.getByText("Planning").first()).toBeVisible();
  });
});

test.describe("Outcome shell (workspace)", () => {
  test("context bar + phase strip + rail render with derived progress", async ({ page }) => {
    await page.goto(`/outcomes/${OUTCOME_ID}`);
    // Outcomes breadcrumb back to list
    await expect(page.getByRole("link", { name: "Outcomes" }).first()).toBeVisible();
    // Phase strip — phasesApproved=0 → Phase 1 of 5 · DISCOVERY
    await expect(page.locator("text=/PHASE 1 OF 5/i")).toBeVisible();
    await expect(page.locator("text=NEXT: ORCHESTRATE")).toBeVisible();
    // Context bar shows owner
    await expect(page.getByText("Sarah Chen").first()).toBeVisible();
    // Rail chapters
    for (const chapter of ["CONTEXT", "CURRENT STATE", "RECOMMENDATIONS", "PLAN"]) {
      await expect(page.locator(`text=${chapter}`).first()).toBeVisible();
    }
  });

  test("completed outcome shows 5/5 approved", async ({ page }) => {
    await page.goto(`/outcomes/${COMPLETED_OUTCOME_ID}`);
    await expect(page.locator("text=/ALL PHASES APPROVED/i")).toBeVisible();
    await expect(page.locator("text=/5\\/5 APPROVED/i")).toBeVisible();
    await expect(page.getByText("Completed").first()).toBeVisible();
  });
});

test.describe("Summary (dossier)", () => {
  test("renders metrics, acceptance, timeline, budget, risks", async ({ page }) => {
    await page.goto(`/outcomes/${OUTCOME_ID}/summary`);
    await expect(page.locator("h1", { hasText: "Summary" })).toBeVisible();
    await expect(page.getByText("Key Metrics").first()).toBeVisible();
    await expect(page.getByText("Acceptance Criteria").first()).toBeVisible();
    await expect(page.getByText("Timeline").first()).toBeVisible();
    await expect(page.getByText("Budget").first()).toBeVisible();
    await expect(page.getByText("Known Risks").first()).toBeVisible();
    await expect(page.getByText("$2.4M")).toBeVisible();
    await expect(page.getByText("9 months")).toBeVisible();
  });

  test("completed outcome shows all acceptance verified", async ({ page }) => {
    await page.goto(`/outcomes/${COMPLETED_OUTCOME_ID}/summary`);
    await expect(page.getByText("6/6 verified")).toBeVisible();
    await expect(page.getByText("$1.2M")).toBeVisible();
  });
});

test.describe("Overview (home)", () => {
  test("shows stat tiles + feedback queue + stakeholders", async ({ page }) => {
    await page.goto(`/outcomes/${OUTCOME_ID}`);
    await expect(page.getByRole("heading", { name: "Overview" }).first()).toBeVisible();
    await expect(page.getByText("Pending feedback", { exact: true })).toBeVisible();
    await expect(page.getByText("Active collaborators", { exact: true })).toBeVisible();
    await expect(page.getByText("Decisions this week", { exact: true })).toBeVisible();
    await expect(page.getByText("Feedback queue", { exact: true })).toBeVisible();
    await expect(page.getByText("Maria Thompson").first()).toBeVisible();
    // Continue Discovery CTA at top
    await expect(page.getByRole("link", { name: /Continue Discovery/ })).toBeVisible();
  });
});

test.describe("Discovery hub + dimensions", () => {
  test("hub renders 2-step wizard + tabs + carried-over CR context", async ({ page }) => {
    await page.goto(`/outcomes/${OUTCOME_ID}/discovery`);
    // h1
    await expect(page.getByRole("heading", { name: "Discovery", level: 1 })).toBeVisible();
    // Tabs
    await expect(page.getByRole("link", { name: /^Discovery$/ }).first()).toBeVisible();
    await expect(page.locator("a", { hasText: /Gap/ }).first()).toBeVisible();
    // 2-step wizard
    await expect(page.locator("text=/Step 1 of 2/")).toBeVisible();
    await expect(page.locator("text=/Step 2 of 2/")).toBeVisible();
    // Carried-over CR context (stakeholders + outcome summary)
    await expect(page.locator("text=From Customer Relations")).toBeVisible();
    await expect(page.getByText("Sarah Chen").first()).toBeVisible();
  });

  test("dimension page renders findings with origin chips and approval triplet", async ({ page }) => {
    await page.goto(`/outcomes/${OUTCOME_ID}/discovery/governance`);
    await expect(page.getByRole("heading", { name: "Governance" }).first()).toBeVisible();
    // Origin chip
    await expect(page.locator("text=Human").first()).toBeVisible();
    // Approval triplet buttons
    await expect(page.getByRole("button", { name: /Reject/ }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: /Approve|Feedback/ }).first()).toBeVisible();
  });

  test("approving a finding flips the card state", async ({ page }) => {
    await page.goto(`/outcomes/${OUTCOME_ID}/discovery/technology`);
    const firstCard = page.locator("article[data-finding]").first();
    await firstCard.scrollIntoViewIfNeeded();
    const before = await firstCard.getAttribute("data-approval");
    const approveBtn = firstCard.getByRole("button", { name: /^Approve(d)?$/ });
    await approveBtn.click();
    const after = await firstCard.getAttribute("data-approval");
    expect(after, `before=${before}`).toBe("approved");
  });
});

test.describe("Gap tab", () => {
  test("renders overall + dimension gaps + scope items + batch bar", async ({ page }) => {
    await page.goto(`/outcomes/${OUTCOME_ID}/discovery/gap`);
    // Overall gap header is now live-derived; assert structural presence + "Overall gap" label
    await expect(page.locator("text=/Overall gap/i").first()).toBeVisible();
    // Five dimension labels render (live percentages may differ from seed)
    for (const label of ["technology", "data", "process", "people", "governance"]) {
      await expect(page.locator(`text=/${label}/i`).first()).toBeVisible();
    }
    // Batch bar
    await expect(page.getByRole("button", { name: /Approve all pending/ })).toBeVisible();
    // Scope cards
    await expect(page.getByText("SAP S/4HANA Migration").first()).toBeVisible();
    await expect(page.getByText("Why it's needed").first()).toBeVisible();
    await expect(page.getByText("If not included").first()).toBeVisible();
  });

  test("Approve all pending flips counts", async ({ page }) => {
    await page.goto(`/outcomes/${OUTCOME_ID}/discovery/gap`);
    await page.getByRole("button", { name: /Approve all pending/ }).click();
    // Counts should reflect approval. Look for "20 of 20 approved" (15 rows + 5 scope = 20)
    await expect(page.locator("text=/20 of 20 approved/")).toBeVisible();
  });
});

test.describe("Orchestrate", () => {
  test("counters + 5 phase cards + batch bar", async ({ page }) => {
    await page.goto(`/outcomes/${OUTCOME_ID}/orchestrate`);
    await expect(page.getByRole("heading", { name: "Orchestrate" }).first()).toBeVisible();
    // Counters
    await expect(page.locator("text=Phases").first()).toBeVisible();
    await expect(page.locator("text=Agents").first()).toBeVisible();
    await expect(page.locator("text=Workflows").first()).toBeVisible();
    await expect(page.locator("text=Tasks").first()).toBeVisible();
    // 5 phases
    const phaseCards = page.locator('article[data-variant="phase"]');
    await expect(phaseCards).toHaveCount(5);
    // First phase
    await expect(page.getByText("Assessment & Planning")).toBeVisible();
    await expect(page.getByText("Governance & Go-Live")).toBeVisible();
    // Trace chip back to gap
    await expect(page.locator('text=/Closes gap:/').first()).toBeVisible();
    // Batch bar
    await expect(page.getByRole("button", { name: /Approve all pending/ })).toBeVisible();
  });
});

test.describe("Automate", () => {
  test("$16.9K/mo total + 5 categories + 10 resources", async ({ page }) => {
    await page.goto(`/outcomes/${OUTCOME_ID}/automate`);
    await expect(page.getByRole("heading", { name: "Automate" }).first()).toBeVisible();
    await expect(page.locator("text=$16.9K").first()).toBeVisible();
    for (const cat of ["Compute & ERP", "Data & Storage", "Networking & Monitoring", "Security & Identity", "AI & Agentic"]) {
      await expect(page.getByText(cat).first()).toBeVisible();
    }
    const resourceCards = page.locator('article[data-variant="resource"]');
    await expect(resourceCards).toHaveCount(10);
    // Trace chip
    await expect(page.locator('text=/Closes gap:/').first()).toBeVisible();
  });
});

test.describe("Testing", () => {
  test("5 gates grouped by cadence", async ({ page }) => {
    await page.goto(`/outcomes/${OUTCOME_ID}/testing`);
    await expect(page.getByRole("heading", { name: /Testing.*Validation/ }).first()).toBeVisible();
    for (const cad of ["Pre-cutover", "During cutover", "Post-cutover"]) {
      await expect(page.getByText(cad).first()).toBeVisible();
    }
    const gates = page.locator('article[data-variant="gate"]');
    await expect(gates).toHaveCount(5);
    // Pass criteria block
    await expect(page.getByText("Pass criteria").first()).toBeVisible();
  });
});

test.describe("Plan (document mode)", () => {
  test("anchor TOC + sections + sign-off CTA", async ({ page }) => {
    await page.goto(`/outcomes/${OUTCOME_ID}/plan`);
    await expect(page.getByRole("heading", { name: "Transformation Plan" })).toBeVisible();
    for (const anchor of [
      "Executive Summary",
      "Goal Achievement",
      "Discovery Findings",
      "Orchestration",
      "Infrastructure",
      "Testing & Validation",
      "Risk Analysis",
      "Roadmap",
      "Sign-Off",
    ]) {
      await expect(page.locator(`aside a[href="#${anchor.toLowerCase().replace(/\s/g, "").replace(/&/g, "")}"], aside a:has-text("${anchor}")`).first()).toBeVisible();
    }
    await expect(page.getByRole("button", { name: /Sign off & generate/ })).toBeVisible();
    // Stats present
    await expect(page.locator("text=$395K").first()).toBeVisible();
    await expect(page.getByText("20 weeks", { exact: true }).first()).toBeVisible();
  });
});

test.describe("App shell interactions", () => {
  test("theme toggle flips light/dark", async ({ page }) => {
    await page.goto("/");
    const initialTheme = await page.evaluate(
      () => document.documentElement.dataset.theme ?? "dark"
    );
    await page.getByRole("button", { name: /Switch to .+ mode/ }).click();
    const newTheme = await page.evaluate(
      () => document.documentElement.dataset.theme
    );
    expect(newTheme).not.toBe(initialTheme);
    // flip back so other tests inherit default
    await page.getByRole("button", { name: /Switch to .+ mode/ }).click();
  });

  test("activity tray opens with recent items", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Activity" }).click();
    await expect(page.locator("text=Recent activity")).toBeVisible();
    await expect(page.locator("text=View all activity →")).toBeVisible();
  });

  test("invite dialog opens from overview page", async ({ page }) => {
    await page.goto(`/outcomes/${OUTCOME_ID}`);
    const inviteButtons = page.getByRole("button", { name: /Invite collaborator/ });
    await inviteButtons.first().click();
    // Dialog title
    await expect(page.locator('[data-slot="dialog-title"]')).toContainText("Invite collaborator");
    await expect(page.locator('input[placeholder*="Jamie"]')).toBeVisible();
  });

  test("inspector toggles + co-pilot tab works", async ({ page }) => {
    await page.goto(`/outcomes/${OUTCOME_ID}/discovery/technology`);
    // Co-pilot tab in inspector
    const copilotTab = page.getByRole("button", { name: /Co-pilot/ });
    await copilotTab.click();
    // Should show at least one AI suggestion or empty state
    const hasAi = await page.locator("text=/AI · Technology|No AI suggestions/").first().isVisible();
    expect(hasAi).toBe(true);
  });
});

test.describe("Bell tray after step", () => {
  test("bell tray links to outcome activity (now /)", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Activity" }).click();
    const viewAll = page.getByRole("link", { name: /View all activity/ });
    await expect(viewAll).toBeVisible();
    const href = await viewAll.getAttribute("href");
    expect(href).toContain(`/outcomes/`);
  });
});

test.describe("Triage signal", () => {
  test("outcomes list shows the Needs you pill on at least one row", async ({ page }) => {
    await page.goto("/");
    // The "Needs you" header column exists
    await expect(
      page.locator("table thead th", { hasText: "Needs you" })
    ).toBeVisible();
    // At least one row carries a count > 0 — Sarah Chen owns
    // enterprise-data-migration which has pending feedback + open findings
    const rowsWithCount = page.locator(
      "tr[data-needs-you]:not([data-needs-you='0'])"
    );
    await expect(rowsWithCount.first()).toBeVisible();
    // The metric tile shows a non-zero count
    await expect(page.getByTestId("needs-you-tile")).toContainText(/[1-9]/);
  });

  test("default sort places Needs you > 0 above zeros", async ({ page }) => {
    await page.goto("/");
    const counts = await page.evaluate(() => {
      const rows = Array.from(
        document.querySelectorAll<HTMLTableRowElement>(
          "tr[data-needs-you]"
        )
      );
      return rows.map((r) => Number(r.dataset.needsYou ?? "0"));
    });
    // No zero-count row should appear before a non-zero row.
    let sawZero = false;
    for (const n of counts) {
      if (n === 0) sawZero = true;
      else if (sawZero) {
        throw new Error(
          `Sort violation: non-zero (${n}) appeared after a zero. Order: ${counts.join(",")}`
        );
      }
    }
    // And at least one of each is present, otherwise the test is vacuous.
    expect(counts.some((n) => n > 0)).toBe(true);
    expect(counts.some((n) => n === 0)).toBe(true);
  });

  test("Show only outcomes that need me filter hides zero-count rows", async ({ page }) => {
    await page.goto("/");
    const allRows = page.locator("tr[data-needs-you]");
    const baseCount = await allRows.count();
    const nonZeroCount = await page
      .locator("tr[data-needs-you]:not([data-needs-you='0'])")
      .count();

    // Pre-flight: there are both kinds, otherwise the filter test is vacuous
    expect(baseCount).toBeGreaterThan(nonZeroCount);

    await page.getByTestId("only-mine-filter").click();
    const filteredCount = await page.locator("tr[data-needs-you]").count();
    expect(filteredCount).toBe(nonZeroCount);

    // Toggle back off — restores the full list
    await page.getByTestId("only-mine-filter").click();
    const restored = await page.locator("tr[data-needs-you]").count();
    expect(restored).toBe(baseCount);
  });
});

test.describe("Console error sweep", () => {
  test("no unexpected console errors across visited pages", () => {
    // De-dupe console errors collected from earlier tests.
    const grouped = new Map<string, number>();
    for (const e of consoleErrors) {
      const key = `${e.url} :: ${e.text}`;
      grouped.set(key, (grouped.get(key) ?? 0) + 1);
    }
    if (grouped.size > 0) {
      const summary = Array.from(grouped.entries())
        .map(([k, n]) => ` × ${n}  ${k}`)
        .join("\n");
      console.warn(`Console errors observed:\n${summary}`);
    }
    // Hard fail on errors that look like runtime crashes
    const crashErrors = Array.from(grouped.keys()).filter(
      (k) => k.includes("pageerror:") || k.includes("Uncaught")
    );
    expect(crashErrors, "unexpected runtime crashes:\n" + crashErrors.join("\n")).toHaveLength(0);
  });
});
