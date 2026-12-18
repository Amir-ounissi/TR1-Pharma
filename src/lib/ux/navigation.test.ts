import { describe, expect, it } from "vitest";
import { getAgentMoreItems, getMobileAgentNavigationItems, getMobileFacilitatorNavigationItems, getNavigationItems, getNavigationSections, getRoleFamily, getRoleLandingPath, isNavigationItemActive } from "./navigation";

describe("role navigation", () => {
  it("keeps agent navigation focused on field work", () => {
    const links = getNavigationItems("agent").map((item) => item.href);
    expect(links).toContain("/dashboard/agent");
    expect(getNavigationSections("agent")[0]?.items[0]?.label).toBe("Mon cockpit");
    expect(links).toEqual(["/dashboard/agent", "/dashboard/agenda", "/dashboard/pharmacies", "/dashboard/orders", "/dashboard/missions", "/dashboard/agent/assistant", "/dashboard/agent/performance", "/dashboard/agent/more"]);
    expect(links).toContain("/dashboard/missions");
    expect(links).toContain("/dashboard/agent/assistant");
    expect(getAgentMoreItems().map((item) => item.href)).toEqual(["/dashboard/agent/performance", "/dashboard/products", "/dashboard/missions", "/dashboard/tasks", "/dashboard/sell-out", "/dashboard/reports", "/dashboard/agent/assistant", "/dashboard/agent/settings"]);
    expect(links).not.toContain("/dashboard/users");
    expect(links).not.toContain("/dashboard/subscription");
    expect(links).not.toContain("/dashboard/admin/onboarding");
  });

  it("adds administration only for authorized roles", () => {
    expect(getNavigationItems("brand_admin").map((item) => item.href)).toContain("/dashboard/imports");
    expect(getNavigationItems("brand_admin").map((item) => item.href)).toContain("/dashboard/subscription");
    expect(getNavigationItems("tr1_manager").map((item) => item.href)).not.toContain("/dashboard/imports");
    expect(getNavigationItems("tr1_manager").map((item) => item.href)).not.toContain("/dashboard/subscription");
    expect(getNavigationItems("brand_admin").map((item) => item.href)).not.toContain("/dashboard/admin/design-system");
    expect(getNavigationItems("brand_admin").map((item) => item.href)).not.toContain("/dashboard/admin/saas");
    expect(getNavigationItems("brand_admin").map((item) => item.href)).not.toContain("/dashboard/admin/saas-commercial");
  });

  it("separates platform pilotage, administration and offer management", () => {
    const sections = getNavigationSections("super_admin", "platform");
    expect(sections.map((section) => section.label)).toEqual([
      "Pilotage plateforme",
      "Administration",
      "Offre & revenus",
    ]);
  });

  it("splits global superadmin navigation from tenant navigation", () => {
    const globalLinks = getNavigationItems("super_admin", "platform").map((item) => item.href);
    const tenantLinks = getNavigationItems("super_admin", "tenant").map((item) => item.href);

    expect(globalLinks).toEqual([
      "/dashboard",
      "/dashboard/admin/prestations",
      "/dashboard/admin/access-requests",
      "/dashboard/admin/onboarding",
      "/dashboard/admin/users",
      "/dashboard/admin/saas",
      "/dashboard/admin/saas-commercial",
      "/dashboard/admin/leads",
      "/catalogue/administration",
    ]);
    expect(globalLinks).not.toContain("/dashboard/users");
    expect(globalLinks).not.toContain("/dashboard/imports");
    expect(tenantLinks).toContain("/dashboard/users");
    expect(tenantLinks).toContain("/dashboard/imports");
    expect(tenantLinks).toContain("/dashboard/connectors");
    expect(tenantLinks).not.toContain("/dashboard/providers");
    expect(tenantLinks).toContain("/dashboard/subscription");
    expect(tenantLinks).not.toContain("/dashboard/admin/leads");
    expect(tenantLinks).not.toContain("/dashboard/admin/saas");
    expect(tenantLinks).not.toContain("/dashboard/admin/saas-commercial");
  });

  it("keeps platform functions hidden from brand admins and preserves field roles", () => {
    const brandAdminLinks = getNavigationItems("brand_admin").map((item) => item.href);
    const facilitatorLinks = getNavigationItems("facilitator").map((item) => item.href);

    expect(brandAdminLinks).not.toContain("/dashboard/admin/users");
    expect(brandAdminLinks).not.toContain("/dashboard/admin/leads");
    expect(brandAdminLinks).not.toContain("/dashboard/admin/saas");
    expect(brandAdminLinks).not.toContain("/dashboard/admin/saas-commercial");
    expect(brandAdminLinks).not.toContain("/catalogue/administration");
    expect(facilitatorLinks).toEqual(["/dashboard/field", "/dashboard/agenda", "/dashboard/missions", "/dashboard/reports", "/dashboard/account"]);
  });

  it("keeps brand navigation separated between pilotage, execution and settings", () => {
    const sections = getNavigationSections("brand_admin");
    expect(sections.find((section) => section.label === "Pilotage")?.items).toEqual([
      expect.objectContaining({ href: "/dashboard", label: "Synthèse" }),
      expect.objectContaining({ href: "/dashboard/pharmacies", label: "Réseau" }),
      expect.objectContaining({ href: "/dashboard/network/commercial", label: "Performance" }),
    ]);
    expect(sections.find((section) => section.label === "Exécution")?.items).toEqual([
      expect.objectContaining({ href: "/dashboard/orders", label: "Commandes" }),
      expect.objectContaining({ href: "/dashboard/missions", label: "Équipe & missions" }),
      expect.objectContaining({ href: "/dashboard/commercial-health", label: "Plan d’action" }),
    ]);
    expect(sections.find((section) => section.label === "Paramètres")?.items.map((item) => item.href)).toEqual([
      "/dashboard/products", "/dashboard/groups", "/dashboard/territories", "/dashboard/imports", "/dashboard/connectors", "/dashboard/users", "/dashboard/subscription",
    ]);
  });

  it("gives Direction one capability-gated read-only destination", () => {
    expect(getNavigationItems("brand_direction").map((item) => item.href)).toEqual(["/dashboard/direction"]);
    expect(getNavigationItems("brand_direction", "tenant", ["core_crm"])).toEqual([]);
    expect(getNavigationItems("brand_direction", "tenant", ["direction_workspace"]).map((item) => item.href)).toEqual(["/dashboard/direction"]);
  });

  it("filters tenant navigation using the active brand capabilities", () => {
    const coreCapabilities = ["core_crm", "orders", "agent_day", "missions", "performance", "distribution"] as const;
    const managerLinks = getNavigationItems("tr1_manager", "tenant", coreCapabilities).map((item) => item.href);
    const adminLinks = getNavigationItems("brand_admin", "tenant", coreCapabilities).map((item) => item.href);
    const agentLinks = getNavigationItems("agent", "tenant", coreCapabilities).map((item) => item.href);
    const agentMoreLinks = getAgentMoreItems(coreCapabilities).map((item) => item.href);
    const mobileAgentLinks = getMobileAgentNavigationItems(coreCapabilities).map((item) => item.href);

    expect(managerLinks).not.toContain("/dashboard/commercial-health");
    expect(managerLinks).toContain("/dashboard");
    expect(managerLinks).toContain("/dashboard/pharmacies");
    expect(managerLinks).toContain("/dashboard/orders");
    expect(adminLinks).not.toContain("/dashboard/connectors");
    expect(adminLinks).toContain("/dashboard/subscription");
    expect(agentLinks).toContain("/dashboard/agent/performance");
    expect(agentLinks).toContain("/dashboard/missions");
    expect(agentLinks).not.toContain("/dashboard/agent/assistant");
    expect(agentMoreLinks).toContain("/dashboard/missions");
    expect(agentMoreLinks).toContain("/dashboard/agent/performance");
    expect(agentMoreLinks).toContain("/dashboard/agent/settings");
    expect(agentMoreLinks).not.toContain("/dashboard/agenda");
    expect(agentMoreLinks).not.toContain("/dashboard/sell-out");
    expect(agentMoreLinks).not.toContain("/dashboard/agent/assistant");
    expect(mobileAgentLinks).toEqual([
      "/dashboard/agent",
      "/dashboard/agenda",
      "/dashboard/pharmacies",
      "/dashboard/orders",
      "/dashboard/agent/more",
    ]);
  });

  it("lets an explicit capability immediately expose its module", () => {
    const capabilities = ["core_crm", "orders", "agent_day", "missions", "performance", "assistant_terrain", "next_best_action", "sell_out", "forecast", "pharma_360", "connectors", "multi_provider"] as const;
    expect(getAgentMoreItems(capabilities).map((item) => item.href)).toContain("/dashboard/agent/assistant");
    expect(getNavigationItems("agent", "tenant", capabilities).map((item) => item.href)).toContain("/dashboard/agent/assistant");
    expect(getAgentMoreItems(capabilities).map((item) => item.href)).toContain("/dashboard/sell-out");
    const managerLinks = getNavigationItems("tr1_manager", "tenant", capabilities).map((item) => item.href);
    const adminLinks = getNavigationItems("brand_admin", "tenant", capabilities).map((item) => item.href);
    expect(managerLinks).toContain("/dashboard/commercial-health");
    expect(managerLinks).toContain("/dashboard/network/commercial");
    expect(managerLinks).toContain("/dashboard/missions");
    expect(adminLinks).toContain("/dashboard/connectors");
    expect(adminLinks).toContain("/dashboard/subscription");
  });

  it("gives facilitators a dedicated mobile navigation", () => {
    expect(getMobileFacilitatorNavigationItems().map((item) => item.href)).toEqual([
      "/dashboard/field",
      "/dashboard/agenda",
      "/dashboard/missions",
      "/dashboard/reports",
      "/dashboard/account",
    ]);
  });

  it("puts the daily agenda directly under the commercial's thumb on mobile", () => {
    expect(getMobileAgentNavigationItems().map((item) => item.href)).toEqual([
      "/dashboard/agent",
      "/dashboard/agenda",
      "/dashboard/pharmacies",
      "/dashboard/orders",
      "/dashboard/agent/more",
    ]);
    expect(getAgentMoreItems().map((item) => item.href)).toContain("/dashboard/agent/performance");
  });

  it("classifies roles and nested active routes", () => {
    expect(getRoleFamily("super_admin")).toBe("admin");
    expect(getRoleFamily("facilitator")).toBe("facilitator");
    expect(getRoleFamily("brand_direction")).toBe("direction");
    expect(isNavigationItemActive("/dashboard/pharmacies/123", "/dashboard/pharmacies")).toBe(true);
    expect(isNavigationItemActive("/dashboard/providers/123", "/dashboard/providers")).toBe(true);
    expect(isNavigationItemActive("/dashboard/commercial-health", "/dashboard")).toBe(false);
  });

  it("sends each role family to its dedicated home", () => {
    expect(getRoleLandingPath("agent")).toBe("/dashboard/agent");
    expect(getRoleLandingPath("facilitator")).toBe("/dashboard/field");
    expect(getRoleLandingPath("brand_direction")).toBe("/dashboard/direction");
    expect(getRoleLandingPath("tr1_manager")).toBe("/dashboard");
    expect(getRoleLandingPath("brand_admin")).toBe("/dashboard");
    expect(getRoleLandingPath("super_admin")).toBe("/dashboard");
  });
});
