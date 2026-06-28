import { useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Upload, FileCode } from "lucide-react";

interface StrategyLoaderProps {
  side: "A" | "B";
  onLoad: (code: string, fileName: string) => void;
  loaded: boolean;
  fileName?: string;
  color: "cyan" | "amber";
}

export default function StrategyLoader({
  side,
  onLoad,
  loaded,
  fileName,
  color,
}: StrategyLoaderProps) {
  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (event) => {
        const code = event.target?.result as string;
        onLoad(code, file.name);
      };
      reader.readAsText(file);
      // Reset input so same file can be re-selected
      e.target.value = "";
    },
    [onLoad]
  );

  const borderColor = color === "cyan" ? "border-cyan/40" : "border-amber/40";
  const hoverBorder = color === "cyan" ? "hover:border-cyan/70" : "hover:border-amber/70";
  const textColor = color === "cyan" ? "text-cyan" : "text-amber";
  const bgHover = color === "cyan" ? "hover:bg-cyan/5" : "hover:bg-amber/5";

  return (
    <div className="flex flex-col items-center gap-2">
      <label
        className={`
          relative flex flex-col items-center justify-center gap-2
          w-full h-24 rounded-md border-2 border-dashed
          ${borderColor} ${hoverBorder} ${bgHover}
          transition-all duration-200 cursor-pointer
          ${loaded ? "bg-card/80" : "bg-card/30"}
        `}
      >
        <input
          type="file"
          accept=".js,.txt"
          onChange={handleFileSelect}
          className="absolute inset-0 opacity-0 cursor-pointer"
        />
        {loaded ? (
          <>
            <FileCode className={`w-6 h-6 ${textColor}`} />
            <span className={`text-xs font-mono ${textColor} truncate max-w-[140px]`}>
              {fileName}
            </span>
          </>
        ) : (
          <>
            <Upload className="w-6 h-6 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">
              Drop <span className={`font-bold ${textColor}`}>Bot {side}</span> strategy
            </span>
          </>
        )}
      </label>
    </div>
  );
}
