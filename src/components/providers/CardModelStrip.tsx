import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import type { CardModelChip } from "./cardModels";

interface CardModelStripProps {
  chips: CardModelChip[];
  className?: string;
}

/**
 * 供应商卡片中央的模型条（仅 Claude Code / Codex）：
 * 上行是默认模型，下行是另外前 2 个模型。固定两行高度与宽度，各张卡对齐。
 */
export function CardModelStrip({ chips, className }: CardModelStripProps) {
  const { t } = useTranslation();
  if (chips.length === 0) return null;

  const defaultChip = chips.find((chip) => chip.isDefault);
  const otherChips = chips.filter((chip) => !chip.isDefault);
  const defaultLabel = t("providerCard.chip.default", { defaultValue: "默认" });

  const renderChip = (
    chip: CardModelChip,
    options?: { className?: string },
  ) => {
    const title = chip.isDefault
      ? t("providerCard.chip.defaultModel", { model: chip.id })
      : chip.hint
        ? `${chip.hint} · ${chip.id}`
        : chip.id;
    return (
      <span
        key={`${chip.isDefault ? "default" : "model"}:${chip.id}`}
        title={title}
        className={cn(
          "inline-flex h-[18px] min-w-0 max-w-full items-center gap-1 rounded-full border px-1.5 text-badge",
          chip.isDefault
            ? "border-direct-border bg-direct-soft text-direct-text"
            : "border-border bg-subtle text-fg-2",
          options?.className,
        )}
      >
        {chip.isDefault && <span className="shrink-0">{defaultLabel}</span>}
        <span className="min-w-0 truncate">{chip.id}</span>
      </span>
    );
  };

  return (
    <div
      role="group"
      aria-label={t("providerCard.chip.models", { count: chips.length })}
      className={cn(
        "flex w-[200px] min-w-0 shrink-0 flex-col items-center justify-center gap-1",
        className,
      )}
    >
      {defaultChip && (
        <div className="flex min-w-0 max-w-full justify-center">
          {renderChip(defaultChip)}
        </div>
      )}
      {otherChips.length > 0 && (
        <div className="flex min-w-0 max-w-full items-center justify-center gap-1">
          {otherChips.map((chip) =>
            renderChip(chip, { className: "max-w-[98px]" }),
          )}
        </div>
      )}
    </div>
  );
}
