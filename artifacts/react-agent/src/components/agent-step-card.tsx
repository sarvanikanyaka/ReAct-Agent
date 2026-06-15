import { AgentStep } from "@workspace/api-client-react";
import { Brain, Activity, Search, Sparkles } from "lucide-react";

export function AgentStepCard({ step, isStreaming = false }: { step: AgentStep; isStreaming?: boolean }) {
  const getStepVisuals = (type: AgentStep["type"]) => {
    switch (type) {
      case "thought":
        return {
          icon: <Brain className="w-4 h-4 text-step-thought" />,
          colorClass: "text-step-thought",
          borderClass: "border-step-thought/20",
          bgClass: "bg-step-thought/5",
          label: "THINKING"
        };
      case "action":
        return {
          icon: <Activity className="w-4 h-4 text-step-action" />,
          colorClass: "text-step-action",
          borderClass: "border-step-action/20",
          bgClass: "bg-step-action/5",
          label: "ACTION"
        };
      case "observation":
        return {
          icon: <Search className="w-4 h-4 text-step-observation" />,
          colorClass: "text-step-observation",
          borderClass: "border-step-observation/20",
          bgClass: "bg-step-observation/5",
          label: "OBSERVATION"
        };
      case "answer":
        return {
          icon: <Sparkles className="w-4 h-4 text-step-answer" />,
          colorClass: "text-step-answer",
          borderClass: "border-step-answer/30",
          bgClass: "bg-step-answer/10",
          label: "FINAL ANSWER"
        };
    }
  };

  const visuals = getStepVisuals(step.type);

  return (
    <div className={`p-4 rounded-lg border ${visuals.borderClass} ${visuals.bgClass} flex flex-col gap-3 font-mono animate-in fade-in slide-in-from-bottom-2 duration-300`}>
      <div className="flex items-center justify-between">
        <div className={`flex items-center gap-2 text-xs font-bold tracking-wider ${visuals.colorClass}`}>
          {visuals.icon}
          <span>{visuals.label}</span>
          {isStreaming && (
            <span className="flex gap-1 ml-2">
              <span className="w-1.5 h-1.5 rounded-full bg-current animate-ping" style={{ animationDelay: "0ms" }} />
              <span className="w-1.5 h-1.5 rounded-full bg-current animate-ping" style={{ animationDelay: "150ms" }} />
              <span className="w-1.5 h-1.5 rounded-full bg-current animate-ping" style={{ animationDelay: "300ms" }} />
            </span>
          )}
        </div>
        <div className="text-[10px] text-muted-foreground opacity-50">
          {new Date(step.createdAt).toLocaleTimeString()}
        </div>
      </div>

      <div className="text-sm leading-relaxed text-foreground/90 whitespace-pre-wrap">
        {step.content}
      </div>

      {(step.tool || step.toolInput) && (
        <div className="mt-2 p-3 bg-background/50 rounded border border-border/50 flex flex-col gap-1.5">
          {step.tool && (
            <div className="flex items-center gap-2 text-xs">
              <span className="text-muted-foreground">Tool:</span>
              <code className="text-step-action bg-step-action/10 px-1.5 py-0.5 rounded">{step.tool}</code>
            </div>
          )}
          {step.toolInput && (
            <div className="flex flex-col gap-1 text-xs">
              <span className="text-muted-foreground">Input:</span>
              <code className="text-foreground bg-muted p-2 rounded block whitespace-pre-wrap">
                {step.toolInput}
              </code>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
