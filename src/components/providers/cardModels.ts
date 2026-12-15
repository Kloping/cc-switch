import type { Provider } from "@/types";
import type { AppId } from "@/lib/api";
import { extractCodexModelName } from "@/utils/codexConfigUtils";

/** 卡片中央展示的一个模型条目 */
export interface CardModelChip {
  /** 模型 ID / 名称（原样展示，过长时由卡片截断） */
  id: string;
  /** 是否为默认模型（Claude Code：ANTHROPIC_MODEL；Codex：config.toml 的 model） */
  isDefault: boolean;
  /** 悬停提示里的可选说明（Claude 角色名 / Codex 显示名） */
  hint?: string;
}

/** 默认模型之外，卡片中央最多再展示 2 个模型 */
const MAX_EXTRA_MODELS = 2;

/**
 * 归一化模型名用于去重：忽略首尾空白和 Claude 的 1M 标记（大小写不敏感）。
 * 默认模型和各角色模型可能只差一个 `[1m]` 后缀，不应在卡片上重复出现。
 */
function modelKey(id: string): string {
  return id
    .trim()
    .toLowerCase()
    .replace(/\[1m\]$/, "")
    .trim();
}

function buildChips(
  defaultModel: string,
  candidates: { id: string; hint?: string }[],
): CardModelChip[] {
  const chips: CardModelChip[] = [];
  const seen = new Set<string>();
  const push = (id: string, isDefault: boolean, hint?: string) => {
    const value = id.trim();
    const key = modelKey(value);
    if (!value || !key || seen.has(key)) return false;
    seen.add(key);
    chips.push({ id: value, isDefault, hint });
    return true;
  };

  // 默认模型固定占一个位置：没有默认模型时只展示前 2 个模型
  if (defaultModel.trim()) {
    push(defaultModel, true);
  }

  let extra = 0;
  for (const candidate of candidates) {
    if (extra >= MAX_EXTRA_MODELS) break;
    if (push(candidate.id, false, candidate.hint)) extra += 1;
  }
  return chips;
}

/** Claude Code 的模型角色，顺序与表单里的「模型映射」一致 */
const CLAUDE_MODEL_ROLES: ReadonlyArray<{ field: string; label: string }> = [
  { field: "ANTHROPIC_DEFAULT_SONNET_MODEL", label: "Sonnet" },
  { field: "ANTHROPIC_DEFAULT_OPUS_MODEL", label: "Opus" },
  { field: "ANTHROPIC_DEFAULT_FABLE_MODEL", label: "Fable" },
  { field: "ANTHROPIC_DEFAULT_HAIKU_MODEL", label: "Haiku" },
  { field: "ANTHROPIC_SMALL_FAST_MODEL", label: "Small Fast" },
  { field: "CLAUDE_CODE_SUBAGENT_MODEL", label: "Subagent" },
];

function claudeModelChips(provider: Provider): CardModelChip[] {
  const settings = provider.settingsConfig as {
    env?: Record<string, unknown>;
  } | null;
  const env: Record<string, unknown> = settings?.env ?? {};
  const valueOf = (field: string) => {
    const value = env[field];
    return typeof value === "string" ? value.trim() : "";
  };
  const candidates = CLAUDE_MODEL_ROLES.map(({ field, label }) => ({
    id: valueOf(field),
    hint: label,
  })).filter((candidate) => candidate.id);
  return buildChips(valueOf("ANTHROPIC_MODEL"), candidates);
}

function codexModelChips(provider: Provider): CardModelChip[] {
  const settings = provider.settingsConfig as {
    config?: unknown;
    modelCatalog?: { models?: unknown };
  } | null;
  const configText =
    typeof settings?.config === "string" ? settings.config : "";
  const defaultModel = (extractCodexModelName(configText) ?? "").trim();
  const rawModels = Array.isArray(settings?.modelCatalog?.models)
    ? settings.modelCatalog.models
    : [];
  const candidates = rawModels.flatMap((entry) => {
    if (!entry || typeof entry !== "object") return [];
    const model = (entry as { model?: unknown }).model;
    const displayName = (entry as { displayName?: unknown }).displayName;
    const id = typeof model === "string" ? model.trim() : "";
    if (!id) return [];
    const name = typeof displayName === "string" ? displayName.trim() : "";
    return [{ id, hint: name && name !== id ? name : undefined }];
  });
  return buildChips(defaultModel, candidates);
}

/**
 * 取供应商卡片中央要展示的模型（仅 Claude Code / Codex）：
 * 默认模型 + 前 2 个其他模型，去重去空，最多 3 个。
 */
export function resolveCardModelChips(
  appId: AppId,
  provider: Provider,
): CardModelChip[] {
  if (appId === "claude") return claudeModelChips(provider);
  if (appId === "codex") return codexModelChips(provider);
  return [];
}
