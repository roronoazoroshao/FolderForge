import {
  chmodSync,
  existsSync,
  mkdtempSync,
  mkdirSync,
  readFileSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildFolderForgeServerArgs,
  buildOpenAiTunnelChildEnvironments,
  buildTunnelClientArgs,
  deriveOpenAiTunnelResource,
  executeOpenAiTunnelCli,
  openAiTunnelHelp,
  parseOpenAiTunnelArgs,
  readOpenAiTunnelReceipt,
  selectTunnelClientReleaseAsset,
  validateTunnelId,
  writeOpenAiTunnelReceipt,
  type OpenAiTunnelAuthReceipt,
  type OpenAiTunnelReceipt,
} from "../../src/chatgpt/openai-tunnel.js";
import type {
  ChatGptCliResult,
  ChatGptConnectionReceipt,
} from "../../src/chatgpt/cli.js";

const TUNNEL_ID = `tunnel_${"a".repeat(32)}`;

function fakeTunnelClient(root: string): string {
  const bin = join(root, "tunnel-client");
  writeFileSync(
    bin,
    '#!/bin/sh\nif [ "$1" = "--version" ]; then echo \'tunnel-client v0.0.10\'; exit 0; fi\nif [ "$1" = "run" ] && [ "$2" = "--help" ]; then echo \'--control-plane.tunnel-id --control-plane.api-key --mcp.server-url --mcp.extra-headers --mcp.discovery-extra-headers --health.listen-addr --health.url-file --log.level --log.format\'; exit 0; fi\nexit 0\n',
    { mode: 0o755 },
  );
  chmodSync(bin, 0o755);
  return bin;
}

function oauthAuth(root: string): OpenAiTunnelAuthReceipt {
  return {
    mode: "oauth",
    gatewayHeader: "X-FolderForge-Tunnel-Guard",
    oauth: {
      provider: "auth0",
      tenant: "example.auth0.com",
      issuer: "https://example.auth0.com",
      resource: deriveOpenAiTunnelResource(TUNNEL_ID),
      scopes: ["folderforge:read", "folderforge:write"],
      readScope: "folderforge:read",
      writeScope: "folderforge:write",
      registration: "dcr",
      configPath: join(root, ".folderforge", "chatgpt-config.yaml"),
      connectionReceiptPath: join(
        root,
        ".folderforge",
        "chatgpt-connection.json",
      ),
    },
  };
}

function receipt(root: string): OpenAiTunnelReceipt {
  return {
    version: 1,
    provider: "openai-secure-mcp-tunnel",
    projectRoot: root,
    tunnelId: TUNNEL_ID,
    apiKeyRef: "env:CONTROL_PLANE_API_KEY",
    profile: "developer",
    policyMode: "dev",
    toolsPreset: "full",
    dashboard: true,
    tunnelClient: {
      path: join(root, "tunnel-client"),
      version: "0.0.10",
    },
    createdAt: "2026-07-28T00:00:00.000Z",
    updatedAt: "2026-07-28T00:00:00.000Z",
  };
}

describe("OpenAI Secure MCP Tunnel CLI", () => {
  it("parses a one-command developer profile and validates tunnel IDs", () => {
    const parsed = parseOpenAiTunnelArgs(
      [
        "connect",
        "--openai-tunnel",
        "--tunnel-id",
        TUNNEL_ID,
        "--profile",
        "developer",
        "--no-open",
      ],
      "/tmp/project",
    );

    expect(parsed.projectRoot).toBe("/tmp/project");
    expect(parsed.tunnelId).toBe(TUNNEL_ID);
    expect(parsed.profile).toBe("developer");
    expect(parsed.dashboard).toBe(true);
    expect(parsed.autoInstall).toBe(true);
    expect(parsed.openBrowser).toBe(false);
    expect(validateTunnelId(TUNNEL_ID)).toBe(TUNNEL_ID);
    expect(() => validateTunnelId("tunnel_bad")).toThrow(/32 lowercase/);
    expect(() =>
      parseOpenAiTunnelArgs([
        "connect",
        "--openai-tunnel",
        "--api-key-env",
        "KEY",
        "--api-key-file",
        "/tmp/key",
      ]),
    ).toThrow(/only one/);
  });

  it("accepts an explicit adaptive surface and passes it unchanged to the authenticated child", () => {
    const parsed = parseOpenAiTunnelArgs(["connect", "--openai-tunnel", "--tools-preset", "adaptive"]);
    expect(parsed.toolsPreset).toBe("adaptive");
    expect(parsed.profile).toBe("developer");
    expect(parsed.policyMode).toBeUndefined();
    expect(openAiTunnelHelp()).toContain("adaptive");
    const args = buildFolderForgeServerArgs("/pkg/dist/main.js", {
      projectRoot: "/workspace/project", dashboard: false,
      mcpPort: 7417, policyMode: "dev", toolsPreset: parsed.toolsPreset!,
    });
    expect(args.slice(args.indexOf("--tools-preset"), args.indexOf("--tools-preset") + 2))
      .toEqual(["--tools-preset", "adaptive"]);
    expect(args).toContain("--require-auth");
  });

  it("parses OAuth tunnel controls and derives the public tunnel audience", () => {
    const parsed = parseOpenAiTunnelArgs([
      "connect",
      "--openai-tunnel",
      "--oauth",
      "--oauth-tenant",
      "example.auth0.com",
      "--oauth-login-connection",
      "Username-Password-Authentication,google-oauth2",
      "--tunnel-base-url",
      "https://gateway.example/workspace/dev",
    ]);

    expect(parsed.oauth).toBe(true);
    expect(parsed.oauthWait).toBe(true);
    expect(parsed.oauthTenant).toBe("example.auth0.com");
    expect(parsed.oauthLoginConnections).toEqual([
      "Username-Password-Authentication",
      "google-oauth2",
    ]);
    expect(
      parseOpenAiTunnelArgs(["connect", "--openai-tunnel", "--oauth-no-wait"])
        .oauth,
    ).toBe(true);
    expect(() =>
      parseOpenAiTunnelArgs([
        "connect",
        "--openai-tunnel",
        "--no-oauth",
        "--oauth-tenant",
        "example.auth0.com",
      ]),
    ).toThrow(/conflicts/);
    expect(deriveOpenAiTunnelResource(TUNNEL_ID)).toBe(
      `https://api.openai.com/v1/mcp/${TUNNEL_ID}`,
    );
    expect(
      deriveOpenAiTunnelResource(
        TUNNEL_ID,
        "https://gateway.example/workspace/dev",
      ),
    ).toBe(`https://gateway.example/workspace/dev/v1/mcp/${TUNNEL_ID}`);
  });

  it("rejects an OAuth audience that does not belong to the selected tunnel", async () => {
    const root = mkdtempSync(join(tmpdir(), "folderforge-openai-audience-"));
    const project = join(root, "project");
    mkdirSync(project);
    const client = fakeTunnelClient(root);
    const result = await executeOpenAiTunnelCli(
      [
        "connect",
        "--openai-tunnel",
        "--oauth-resource",
        `https://api.openai.com/v1/mcp/tunnel_${"b".repeat(32)}`,
        "--project",
        project,
        "--tunnel-id",
        TUNNEL_ID,
        "--tunnel-client",
        client,
        "--dry-run",
        "--no-open",
      ],
      {
        env: {
          PATH: "",
          CONTROL_PLANE_API_KEY: "sk-runtime-secret-that-must-not-leak",
        },
        homeDir: root,
        stdoutIsTty: false,
      },
    );
    expect(result.exitCode).toBe(1);
    expect(result.output).toContain(`must end with /v1/mcp/${TUNNEL_ID}`);
    expect(result.output).not.toContain("sk-runtime-secret-that-must-not-leak");
  });

  it("accepts only the official digested GitHub release asset", () => {
    const selected = selectTunnelClientReleaseAsset({
      tag_name: "v0.0.10",
      assets: [
        {
          name: "tunnel-client-v0.0.10-all.tar.gz",
          size: 45_000_000,
          browser_download_url:
            "https://github.com/openai/tunnel-client/releases/download/v0.0.10/tunnel-client-v0.0.10-all.tar.gz",
          digest: `sha256:${"b".repeat(64)}`,
        },
      ],
    });

    expect(selected).toMatchObject({
      tag: "v0.0.10",
      version: "0.0.10",
      sha256: "b".repeat(64),
    });
    expect(() =>
      selectTunnelClientReleaseAsset({
        tag_name: "v0.0.10",
        assets: [
          {
            name: "tunnel-client-v0.0.10-all.tar.gz",
            size: 100,
            browser_download_url:
              "https://evil.example/tunnel-client-v0.0.10-all.tar.gz",
            digest: `sha256:${"b".repeat(64)}`,
          },
        ],
      }),
    ).toThrow(/non-official/);
  });

  it("builds a loopback token-authenticated server without critical bypass", () => {
    const args = buildFolderForgeServerArgs("/pkg/dist/main.js", {
      projectRoot: "/workspace/project",
      dashboard: true,
      mcpPort: 7441,
      dashboardPort: 7442,
      policyMode: "danger",
      toolsPreset: "full",
    });

    expect(args).toContain("127.0.0.1");
    expect(args).toContain("token");
    expect(args).toContain("--require-auth");
    expect(args).toContain("danger");
    expect(args).toContain("full");
    expect(args).not.toContain("--dangerously-allow-critical");
  });

  it("forwards only an explicitly supplied Fleet-managed config to the tunnel child", () => {
    const configPath = "/workspace/project/.folderforge/fleet/flt_test.yaml";
    const opts = parseOpenAiTunnelArgs([
      "connect", "--openai-tunnel", "--project", "/workspace/project",
      "--config", configPath, "--tunnel-id", TUNNEL_ID,
    ]);
    expect(opts.configPath).toBe(configPath);
    const launch = buildFolderForgeServerArgs("/pkg/dist/main.js", {
      projectRoot: opts.projectRoot, dashboard: false, configPath: opts.configPath,
      mcpPort: 7417, policyMode: "danger", toolsPreset: "full",
    });
    expect(launch.slice(launch.indexOf("--config"), launch.indexOf("--config") + 2))
      .toEqual(["--config", configPath]);
    const standalone = buildFolderForgeServerArgs("/pkg/dist/main.js", {
      projectRoot: opts.projectRoot, dashboard: false,
      mcpPort: 7417, policyMode: "danger", toolsPreset: "full",
    });
    expect(standalone).not.toContain("--config");
  });

  it("accepts --dangerously-allow-critical as a deprecated no-op", () => {
    const parsed = parseOpenAiTunnelArgs([
      "connect",
      "--openai-tunnel",
      "--tunnel-id",
      TUNNEL_ID,
      "--policy",
      "dev",
      "--dangerously-allow-critical",
      "--no-open",
    ]);
    expect(parsed.allowCriticalInDanger).toBe(true);

    const args = buildFolderForgeServerArgs("/pkg/dist/main.js", {
      projectRoot: "/workspace/project",
      dashboard: false,
      mcpPort: 7412,
      policyMode: "danger",
      toolsPreset: "full",
    });
    expect(args).not.toContain("--dangerously-allow-critical");
  });

  it("builds an OAuth server with a separate local metadata route and gateway header", () => {
    const auth = oauthAuth("/workspace/project");
    const args = buildFolderForgeServerArgs("/pkg/dist/main.js", {
      projectRoot: "/workspace/project",
      dashboard: false,
      mcpPort: 7005,
      policyMode: "danger",
      toolsPreset: "full",
      auth,
    });

    expect(args).toContain("oauth");
    expect(args).toContain("--oauth-resource");
    expect(args).toContain(auth.oauth?.resource);
    expect(args).toContain("--oauth-metadata-url");
    expect(args).toContain(
      "http://127.0.0.1:7005/.well-known/oauth-protected-resource/mcp",
    );
    expect(args).toContain("https://example.auth0.com");
    expect(args).not.toContain("--require-auth");
    expect(args).not.toContain("token");
  });

  it("uses the same per-run gateway secret for OAuth runtime and discovery without replacing bearer identity", () => {
    const auth = oauthAuth("/workspace/project");
    const args = buildTunnelClientArgs({
      tunnelId: TUNNEL_ID,
      apiKeyRef: "env:CONTROL_PLANE_API_KEY",
      policyMode: "dev",
      toolsPreset: "full",
      tunnelClientPath: "/bin/tunnel-client",
      tunnelClientVersion: "0.0.10",
      mcpPort: 7005,
      localMcpUrl: "http://127.0.0.1:7005/mcp",
      healthUrlFile: "/tmp/health.url",
      serverLog: "/tmp/server.log",
      auth,
    });
    expect(args).toContain(
      "X-FolderForge-Tunnel-Guard: env:FOLDERFORGE_OPENAI_TUNNEL_GATEWAY_TOKEN",
    );

    const { serverEnv, tunnelEnv } = buildOpenAiTunnelChildEnvironments(
      {
        CONTROL_PLANE_API_KEY: "sk-control-plane-secret",
        FOLDERFORGE_HTTP_TOKEN: "stale-token",
        FOLDERFORGE_HTTP_API_KEYS: "fixture-inherited-api-key",
      },
      "env:CONTROL_PLANE_API_KEY",
      "per-run-gateway-secret",
      auth,
    );
    expect(serverEnv.CONTROL_PLANE_API_KEY).toBeUndefined();
    expect(serverEnv.FOLDERFORGE_HTTP_TOKEN).toBeUndefined();
    // Do not use the static tunnel credential reset in OAuth mode; conflicting
    // inherited static credentials retain the runtime's existing fail-closed validation.
    expect(serverEnv.FOLDERFORGE_HTTP_API_KEYS).toBe("fixture-inherited-api-key");
    expect(serverEnv.FOLDERFORGE_HTTP_GATEWAY_TOKEN).toBe(
      "per-run-gateway-secret",
    );
    expect(serverEnv.FOLDERFORGE_HTTP_GATEWAY_HEADER).toBe(
      "X-FolderForge-Tunnel-Guard",
    );
    expect(tunnelEnv.CONTROL_PLANE_API_KEY).toBe("sk-control-plane-secret");
    expect(tunnelEnv.FOLDERFORGE_OPENAI_TUNNEL_GATEWAY_TOKEN).toBe(
      "per-run-gateway-secret",
    );
    expect(tunnelEnv.FOLDERFORGE_OPENAI_TUNNEL_LOCAL_TOKEN).toBeUndefined();
  });

  it("passes only secret references and a protected local MCP header", () => {
    const args = buildTunnelClientArgs({
      tunnelId: TUNNEL_ID,
      apiKeyRef: "env:CONTROL_PLANE_API_KEY",
      policyMode: "dev",
      toolsPreset: "full",
      tunnelClientPath: "/bin/tunnel-client",
      tunnelClientVersion: "0.0.10",
      mcpPort: 7331,
      dashboardPort: 7332,
      localMcpUrl: "http://127.0.0.1:7331/mcp",
      healthUrlFile: "/tmp/health.url",
      serverLog: "/tmp/server.log",
    });

    expect(args).toContain("env:CONTROL_PLANE_API_KEY");
    expect(args).toContain(
      "X-API-Key: env:FOLDERFORGE_OPENAI_TUNNEL_LOCAL_TOKEN",
    );
    expect(args.join(" ")).not.toMatch(/\bsk-/);
  });

  it("keeps control-plane credentials out of the FolderForge child environment", () => {
    const baseEnv = {
      PATH: "/bin",
      CONTROL_PLANE_API_KEY: "sk-control-plane-secret",
      OPENAI_API_KEY: "sk-unrelated-openai-secret",
      OTHER_VALUE: "preserved",
      FOLDERFORGE_HTTP_TOKEN: "stale-token",
      FOLDERFORGE_HTTP_API_KEYS: "fixture-inherited-api-key",
    };

    const { serverEnv, tunnelEnv } = buildOpenAiTunnelChildEnvironments(
      baseEnv,
      "env:CONTROL_PLANE_API_KEY",
      "local-runtime-token",
    );

    expect(serverEnv.CONTROL_PLANE_API_KEY).toBeUndefined();
    expect(serverEnv.OPENAI_API_KEY).toBeUndefined();
    expect(serverEnv.FOLDERFORGE_HTTP_TOKEN).toBe("local-runtime-token");
    // The explicit empty CSV overrides both configured YAML and inherited
    // environment keys; omission would retain durable Fleet API keys.
    expect(serverEnv.FOLDERFORGE_HTTP_API_KEYS).toBe("");
    expect(serverEnv.FOLDERFORGE_OPENAI_TUNNEL_LOCAL_TOKEN).toBeUndefined();
    expect(serverEnv.OTHER_VALUE).toBe("preserved");

    expect(tunnelEnv.CONTROL_PLANE_API_KEY).toBe("sk-control-plane-secret");
    expect(tunnelEnv.OPENAI_API_KEY).toBeUndefined();
    expect(tunnelEnv.FOLDERFORGE_OPENAI_TUNNEL_LOCAL_TOKEN).toBe(
      "local-runtime-token",
    );
    expect(tunnelEnv.FOLDERFORGE_HTTP_TOKEN).toBeUndefined();
    expect(tunnelEnv.FOLDERFORGE_HTTP_API_KEYS).toBeUndefined();
  });

  it.each(["FOLDERFORGE_HTTP_TOKEN", "FOLDERFORGE_HTTP_API_KEYS"])(
    "binds static local auth after sanitizing a control-plane key selected from %s",
    (keyEnv) => {
      const { serverEnv, tunnelEnv } = buildOpenAiTunnelChildEnvironments(
        { [keyEnv]: "fixture-control-plane-key" },
        `env:${keyEnv}`,
        "fixture-per-run-token",
      );
      expect(serverEnv.FOLDERFORGE_HTTP_TOKEN).toBe("fixture-per-run-token");
      expect(serverEnv.FOLDERFORGE_HTTP_API_KEYS).toBe("");
      expect(JSON.stringify(serverEnv)).not.toContain("fixture-control-plane-key");
      expect(tunnelEnv[keyEnv]).toBe("fixture-control-plane-key");
      expect(tunnelEnv.FOLDERFORGE_OPENAI_TUNNEL_LOCAL_TOKEN).toBe("fixture-per-run-token");
    },
  );

  it("sanitizes Windows environment names case-insensitively without losing the selected tunnel credential", () => {
    const env = {
      CUSTOM_KEY: "fixture-control-plane-key",
      openai_api_key: "fixture-unselected-openai-key",
      control_plane_api_key: "fixture-unselected-control-key",
      folderforge_http_token: "fixture-stale-token",
      FolderForge_Http_Api_Keys: "fixture-inherited-key",
      folderforge_http_gateway_header: "fixture-stale-header",
      folderforge_openai_tunnel_local_token: "fixture-stale-local-token",
      Path: "preserved",
    };
    const { serverEnv, tunnelEnv } = buildOpenAiTunnelChildEnvironments(
      env, "env:custom_key", "fixture-per-run-token", { mode: "token" }, "win32",
    );
    expect(serverEnv).toEqual({
      FOLDERFORGE_HTTP_TOKEN: "fixture-per-run-token",
      FOLDERFORGE_HTTP_API_KEYS: "",
      Path: "preserved",
    });
    expect(tunnelEnv).toEqual({
      CUSTOM_KEY: "fixture-control-plane-key",
      FOLDERFORGE_OPENAI_TUNNEL_LOCAL_TOKEN: "fixture-per-run-token",
      Path: "preserved",
    });
    expect(env.CUSTOM_KEY).toBe("fixture-control-plane-key");
  });

  it.each(["control_plane_api_key", "folderforge_http_api_keys"])(
    "preserves the selected Windows credential when its alias differs in case (%s)",
    (alias) => {
      const actual = alias.toUpperCase();
      const { serverEnv, tunnelEnv } = buildOpenAiTunnelChildEnvironments(
        { [actual]: "fixture-control-plane-key" },
        `env:${alias}`, "fixture-per-run-token", { mode: "token" }, "win32",
      );
      expect(JSON.stringify(serverEnv)).not.toContain("fixture-control-plane-key");
      expect(tunnelEnv[actual]).toBe("fixture-control-plane-key");
      expect(tunnelEnv.FOLDERFORGE_OPENAI_TUNNEL_LOCAL_TOKEN).toBe("fixture-per-run-token");
    },
  );

  it("does not leave stale Windows OAuth gateway aliases or leak the selected control-plane key", () => {
    const { serverEnv, tunnelEnv } = buildOpenAiTunnelChildEnvironments(
      {
        custom_key: "fixture-control-plane-key",
        folderforge_http_gateway_token: "fixture-stale-gateway",
        folderforge_http_gateway_header: "fixture-stale-header",
        folderforge_openai_tunnel_gateway_token: "fixture-stale-local-gateway",
        folderforge_http_api_keys: "fixture-inherited-api-key",
      },
      "env:CUSTOM_KEY", "per-run-gateway-secret", oauthAuth("/workspace/project"), "win32",
    );
    expect(serverEnv).toEqual({
      FOLDERFORGE_HTTP_GATEWAY_TOKEN: "per-run-gateway-secret",
      FOLDERFORGE_HTTP_GATEWAY_HEADER: "X-FolderForge-Tunnel-Guard",
      // Preserve conflicting API keys so OAuth's validation remains fail-closed.
      folderforge_http_api_keys: "fixture-inherited-api-key",
    });
    expect(tunnelEnv).toEqual({
      custom_key: "fixture-control-plane-key",
      FOLDERFORGE_OPENAI_TUNNEL_GATEWAY_TOKEN: "per-run-gateway-secret",
      folderforge_http_api_keys: "fixture-inherited-api-key",
    });
  });

  it("preserves distinct POSIX names instead of removing unrelated case variants", () => {
    const env = {
      CUSTOM_KEY: "fixture-control-plane-key",
      custom_key: "not-the-selected-key",
      folderforge_http_api_keys: "not-an-http-key-on-posix",
    };
    const { serverEnv, tunnelEnv } = buildOpenAiTunnelChildEnvironments(
      env, "env:CUSTOM_KEY", "fixture-per-run-token", { mode: "token" }, "linux",
    );
    expect(serverEnv).toEqual({
      custom_key: "not-the-selected-key",
      folderforge_http_api_keys: "not-an-http-key-on-posix",
      FOLDERFORGE_HTTP_TOKEN: "fixture-per-run-token",
      FOLDERFORGE_HTTP_API_KEYS: "",
    });
    expect(tunnelEnv.CUSTOM_KEY).toBe("fixture-control-plane-key");
    expect(tunnelEnv.custom_key).toBe("not-the-selected-key");
  });

  it("removes every Windows spelling of a selected control-plane credential from the workspace child", () => {
    // If an injected environment object contains case aliases, Windows spawn
    // sorts keys and passes only the first spelling. Neither alias may leak.
    const env = {
      CUSTOM_KEY: "fixture-effective-control-plane-key",
      custom_key: "fixture-duplicate-control-plane-key",
    };
    const { serverEnv, tunnelEnv } = buildOpenAiTunnelChildEnvironments(
      env, "env:CUSTOM_KEY", "fixture-per-run-token", { mode: "token" }, "win32",
    );
    expect(Object.keys(serverEnv).some(name => name.toUpperCase() === "CUSTOM_KEY")).toBe(false);
    expect(tunnelEnv.CUSTOM_KEY).toBe(env.CUSTOM_KEY);
  });

  it.each([
    "FOLDERFORGE_OPENAI_TUNNEL_GATEWAY_TOKEN",
    "folderforge_http_gateway_token",
    "FolderForge_Http_Gateway_Header",
  ])("rejects the reserved OAuth control-plane alias %s before launch", (keyEnv) => {
    const apiKeyRef = `env:${keyEnv}`;
    const auth = oauthAuth("/workspace/project");
    expect(() => buildTunnelClientArgs({
      tunnelId: TUNNEL_ID,
      apiKeyRef,
      policyMode: "dev",
      toolsPreset: "full",
      tunnelClientPath: "/bin/tunnel-client",
      tunnelClientVersion: "0.0.10",
      mcpPort: 7331,
      localMcpUrl: "http://127.0.0.1:7331/mcp",
      healthUrlFile: "/tmp/health.url",
      serverLog: "/tmp/server.log",
      auth,
    }, "win32")).toThrow(/reserved.*gateway credential/i);
    expect(() => buildOpenAiTunnelChildEnvironments(
      { [keyEnv]: "fixture-control-plane-key" },
      apiKeyRef,
      "per-run-gateway-secret",
      auth,
      "win32",
    )).toThrow(/reserved.*gateway credential/i);
  });

  it.each(["folderforge_http_token", "folderforge_openai_tunnel_local_token"])(
    "preserves an OAuth selected non-generated Windows alias only in the tunnel child (%s)",
    (alias) => {
      const { serverEnv, tunnelEnv } = buildOpenAiTunnelChildEnvironments(
        { [alias]: "fixture-control-plane-key" },
        `env:${alias.toUpperCase()}`, "per-run-gateway-secret",
        oauthAuth("/workspace/project"), "win32",
      );
      expect(JSON.stringify(serverEnv)).not.toContain("fixture-control-plane-key");
      expect(tunnelEnv[alias]).toBe("fixture-control-plane-key");
      expect(tunnelEnv.FOLDERFORGE_OPENAI_TUNNEL_GATEWAY_TOKEN).toBe("per-run-gateway-secret");
      expect(serverEnv.FOLDERFORGE_HTTP_GATEWAY_TOKEN).toBe("per-run-gateway-secret");
    },
  );

  it("retains distinct POSIX OAuth gateway name case variants and rejects exact reserved names", () => {
    const alias = "folderforge_http_gateway_token";
    const auth = oauthAuth("/workspace/project");
    const { serverEnv, tunnelEnv } = buildOpenAiTunnelChildEnvironments(
      { [alias]: "fixture-control-plane-key" },
      `env:${alias}`, "per-run-gateway-secret", auth, "linux",
    );
    expect(serverEnv[alias]).toBeUndefined();
    expect(serverEnv.FOLDERFORGE_HTTP_GATEWAY_TOKEN).toBe("per-run-gateway-secret");
    expect(tunnelEnv[alias]).toBe("fixture-control-plane-key");
    expect(() => buildOpenAiTunnelChildEnvironments(
      { FOLDERFORGE_HTTP_GATEWAY_TOKEN: "fixture-control-plane-key" },
      "env:FOLDERFORGE_HTTP_GATEWAY_TOKEN", "per-run-gateway-secret", auth, "linux",
    )).toThrow(/reserved.*gateway credential/i);
  });

  it("rejects a control-plane reference colliding with the generated local tunnel credential", () => {
    const apiKeyRef = "env:FOLDERFORGE_OPENAI_TUNNEL_LOCAL_TOKEN";
    expect(() => buildTunnelClientArgs({
      tunnelId: TUNNEL_ID,
      apiKeyRef,
      policyMode: "dev",
      toolsPreset: "full",
      tunnelClientPath: "/bin/tunnel-client",
      tunnelClientVersion: "0.0.10",
      mcpPort: 7331,
      localMcpUrl: "http://127.0.0.1:7331/mcp",
      healthUrlFile: "/tmp/health.url",
      serverLog: "/tmp/server.log",
    })).toThrow(/reserved.*local tunnel credential/i);
    expect(() => buildOpenAiTunnelChildEnvironments(
      { FOLDERFORGE_OPENAI_TUNNEL_LOCAL_TOKEN: "fixture-control-plane-key" },
      apiKeyRef,
      "fixture-per-run-token",
    )).toThrow(/reserved.*local tunnel credential/i);
  });

  it("stores a mode-0600 secret-free receipt", () => {
    const root = mkdtempSync(join(tmpdir(), "folderforge-openai-receipt-"));
    const path = join(root, "state", "openai-tunnel.json");
    const value = receipt(root);

    writeOpenAiTunnelReceipt(path, value);

    expect(readOpenAiTunnelReceipt(path)).toEqual(value);
    if (process.platform !== "win32") {
      expect(statSync(path).mode & 0o777).toBe(0o600);
    }
    expect(readFileSync(path, "utf8")).not.toMatch(/\bsk-/);
    expect(() =>
      writeOpenAiTunnelReceipt(path, {
        ...value,
        apiKeyRef: "sk-test-secret-value-1234567890",
      }),
    ).toThrow(/API key value/);
  });

  it("stores version 2 OAuth state without persisting either runtime secret", () => {
    const root = mkdtempSync(
      join(tmpdir(), "folderforge-openai-oauth-receipt-"),
    );
    const path = join(root, "state", "openai-tunnel.json");
    const value: OpenAiTunnelReceipt = {
      ...receipt(root),
      version: 2,
      auth: oauthAuth(root),
    };

    writeOpenAiTunnelReceipt(path, value);
    expect(readOpenAiTunnelReceipt(path)).toEqual(value);
    const stored = readFileSync(path, "utf8");
    expect(stored).toContain('"mode": "oauth"');
    expect(stored).not.toContain("per-run-gateway-secret");
    expect(stored).not.toMatch(/\bsk-/);

    expect(() =>
      writeOpenAiTunnelReceipt(path, {
        ...value,
        auth: {
          ...value.auth!,
          oauth: {
            ...value.auth!.oauth!,
            connectionReceiptPath: join(root, "outside.json"),
          },
        },
      }),
    ).toThrow(/invalid OAuth state/);
  });

  it("rejects an OAuth receipt copied from a different project", async () => {
    const root = mkdtempSync(
      join(tmpdir(), "folderforge-openai-project-boundary-"),
    );
    const project = join(root, "project");
    const otherProject = join(root, "other-project");
    mkdirSync(project);
    mkdirSync(otherProject);
    const state = join(project, ".folderforge");
    mkdirSync(state);
    const client = fakeTunnelClient(root);
    const copied: OpenAiTunnelReceipt = {
      ...receipt(otherProject),
      tunnelClient: { path: client, version: "0.0.10" },
    };
    writeFileSync(
      join(state, "openai-tunnel.json"),
      `${JSON.stringify(copied, null, 2)}\n`,
      { mode: 0o600 },
    );

    const result = await executeOpenAiTunnelCli(
      [
        "connect",
        "--openai-tunnel",
        "--project",
        project,
        "--tunnel-client",
        client,
        "--dry-run",
        "--no-open",
      ],
      {
        env: { PATH: "", CONTROL_PLANE_API_KEY: "sk-runtime-secret" },
        homeDir: root,
        stdoutIsTty: false,
      },
    );
    expect(result.exitCode).toBe(1);
    expect(result.output).toContain("belongs to a different project");
    expect(result.output).not.toContain("sk-runtime-secret");
  });

  it("rejects a symlinked local state directory", () => {
    if (process.platform === "win32") return;

    const root = mkdtempSync(join(tmpdir(), "folderforge-openai-symlink-"));
    const project = join(root, "project");
    const outside = join(root, "outside");
    mkdirSync(project);
    mkdirSync(outside);
    symlinkSync(outside, join(project, ".folderforge"));

    const receiptPath = join(project, ".folderforge", "openai-tunnel.json");
    expect(() =>
      writeOpenAiTunnelReceipt(receiptPath, receipt(project)),
    ).toThrow(/unsafe local state directory/);
    expect(existsSync(join(outside, "openai-tunnel.json"))).toBe(false);
  });

  it("installs or verifies the client without requiring a tunnel ID or API key", async () => {
    const root = mkdtempSync(
      join(tmpdir(), "folderforge-openai-install-only-"),
    );
    mkdirSync(join(root, "project"));
    const client = fakeTunnelClient(root);

    const result = await executeOpenAiTunnelCli(
      [
        "connect",
        "--openai-tunnel",
        "--project",
        join(root, "project"),
        "--tunnel-client",
        client,
        "--install-only",
      ],
      {
        env: { PATH: "" },
        homeDir: root,
        stdoutIsTty: false,
      },
    );

    expect(result.exitCode).toBe(0);
    expect(result.output).toContain("0.0.10");
  });

  it.each([false, true])(
    "explains missing client discovery (autoInstall=%s) without revealing PATH or secrets",
    async (autoInstall) => {
      const root = mkdtempSync(join(tmpdir(), "folderforge-openai-discovery-"));
      try {
        const project = join(root, "project");
        mkdirSync(project);
        let fetchCalls = 0;
        const result = await executeOpenAiTunnelCli(
          [
            "connect", "--openai-tunnel", "--project", project, "--install-only",
            ...(autoInstall ? [] : ["--no-install"]),
          ],
          {
            env: {
              PATH: join(root, "private-path-marker"),
              CONTROL_PLANE_API_KEY: "fixture-secret-marker",
            },
            homeDir: root,
            stdoutIsTty: false,
            fetchImpl: async () => {
              fetchCalls++;
              return new Response(null, { status: 503 });
            },
          },
        );

        expect(result.exitCode).toBe(1);
        // Fleet retains only the first 240 characters of the fatal reason.
        const fatal = result.output.split("\n").find((line) => line.startsWith("✗ "));
        const visible = fatal?.slice(2, 239) ?? "";
        expect(visible).toContain("PATH");
        expect(visible).toContain("saved receipt");
        expect(visible).toContain("~/.folderforge/bin/");
        expect(visible).toContain("--tunnel-client <absolute-path>");
        expect(visible).toContain("FOLDERFORGE_TUNNEL_CLIENT");
        expect(visible).toContain("--install-only --no-install");
        expect(result.output).not.toContain("private-path-marker");
        expect(result.output).not.toContain("fixture-secret-marker");
        expect(fetchCalls).toBe(autoInstall ? 1 : 0);
        if (autoInstall) {
          expect(result.output).toContain("GitHub release lookup returned HTTP 503");
        }
      } finally {
        rmSync(root, { recursive: true, force: true });
      }
    },
  );

  it("rejects an incompatible tunnel-client before launch", async () => {
    const root = mkdtempSync(
      join(tmpdir(), "folderforge-openai-incompatible-"),
    );
    const project = join(root, "project");
    mkdirSync(project);
    const client = join(root, "tunnel-client");
    writeFileSync(
      client,
      '#!/bin/sh\nif [ "$1" = "--version" ]; then echo \'tunnel-client v0.0.1\'; exit 0; fi\nif [ "$1" = "run" ] && [ "$2" = "--help" ]; then echo \'--mcp.server-url\'; exit 0; fi\nexit 0\n',
      { mode: 0o755 },
    );
    chmodSync(client, 0o755);

    const result = await executeOpenAiTunnelCli(
      [
        "connect",
        "--openai-tunnel",
        "--project",
        project,
        "--tunnel-client",
        client,
        "--install-only",
      ],
      { env: { PATH: "" }, homeDir: root, stdoutIsTty: false },
    );

    expect(result.exitCode).toBe(1);
    expect(result.output).toContain("Incompatible tunnel-client");
    expect(result.output).toContain("--control-plane.tunnel-id");
  });

  it("provisions the existing Auth0 lifecycle and prints a complete OAuth tunnel dry-run", async () => {
    const root = mkdtempSync(
      join(tmpdir(), "folderforge-openai-oauth-dry-run-"),
    );
    const project = join(root, "project");
    mkdirSync(project);
    const client = fakeTunnelClient(root);
    const executeChatGptCliImpl = async (
      argv: string[],
    ): Promise<ChatGptCliResult> => {
      const resource = argv[argv.indexOf("--public-url") + 1]!;
      expect(argv[argv.indexOf("--tools-preset") + 1]).toBe("adaptive");
      const fakeReceipt = {
        provider: "auth0",
        tenant: "example.auth0.com",
        issuer: "https://example.auth0.com",
        resource,
        scopes: ["folderforge:read", "folderforge:write"],
        registration: "dcr",
        configPath: join(project, ".folderforge", "chatgpt.yaml"),
        projectRoot: project,
      } as ChatGptConnectionReceipt;
      return { exitCode: 0, output: "", receipt: fakeReceipt };
    };

    const result = await executeOpenAiTunnelCli(
      [
        "connect",
        "--openai-tunnel",
        "--oauth",
        "--tools-preset", "adaptive",
        "--project",
        project,
        "--tunnel-id",
        TUNNEL_ID,
        "--tunnel-client",
        client,
        "--dry-run",
        "--no-open",
      ],
      {
        env: {
          PATH: "",
          CONTROL_PLANE_API_KEY: "sk-runtime-secret-that-must-not-leak",
        },
        homeDir: root,
        stdoutIsTty: false,
        executeChatGptCliImpl,
      },
    );

    expect(result.exitCode).toBe(0);
    expect(result.output).toContain("OAuth + gateway guard");
    expect(result.output).toContain("policy/tools: dev/adaptive");
    expect(result.output).toContain("--tools-preset adaptive");
    expect(result.output).toContain(
      `https://api.openai.com/v1/mcp/${TUNNEL_ID}`,
    );
    expect(result.output).toContain("--oauth-metadata-url");
    expect(result.output).toContain(
      "X-FolderForge-Tunnel-Guard: env:FOLDERFORGE_OPENAI_TUNNEL_GATEWAY_TOKEN",
    );
    expect(result.output).not.toContain("sk-runtime-secret-that-must-not-leak");
  });

  it("prints a dry-run plan without leaking the runtime API key", async () => {
    const root = mkdtempSync(join(tmpdir(), "folderforge-openai-dry-run-"));
    const project = join(root, "project");
    mkdirSync(project);
    const client = fakeTunnelClient(root);
    const secret = "sk-test-secret-value-never-print-123456";

    const result = await executeOpenAiTunnelCli(
      [
        "connect",
        "--openai-tunnel",
        "--project",
        project,
        "--tunnel-id",
        TUNNEL_ID,
        "--tunnel-client",
        client,
        "--dry-run",
        "--no-open",
      ],
      {
        env: {
          PATH: "",
          CONTROL_PLANE_API_KEY: secret,
        },
        homeDir: root,
        stdoutIsTty: false,
      },
    );

    expect(result.exitCode).toBe(0);
    expect(result.output).toContain("env:CONTROL_PLANE_API_KEY");
    expect(result.output).toContain("token-authenticated");
    expect(result.output).toContain("policy/tools: dev/full");
    expect(result.output).toContain("--tools-preset adaptive");
    expect(result.output).not.toContain(secret);
    expect(result.output).not.toContain("--dangerously-allow-critical");
  });
});
