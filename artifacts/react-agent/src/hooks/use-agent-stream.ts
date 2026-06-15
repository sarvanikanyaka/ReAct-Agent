import { useState, useRef, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getListAgentSessionsQueryKey } from "@workspace/api-client-react";
import type { AgentStep, AgentSession } from "@workspace/api-client-react";

export function useAgentStream() {
  const [isRunning, setIsRunning] = useState(false);
  const [steps, setSteps] = useState<AgentStep[]>([]);
  const [session, setSession] = useState<AgentSession | null>(null);
  const [error, setError] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const abortControllerRef = useRef<AbortController | null>(null);

  const runAgent = useCallback(async (question: string) => {
    setIsRunning(true);
    setSteps([]);
    setError(null);
    setSession(null);
    
    abortControllerRef.current = new AbortController();

    try {
      const response = await fetch(`${import.meta.env.BASE_URL}api/agent/run`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok || !response.body) {
        throw new Error("Failed to start agent run");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const event = JSON.parse(line.slice(6));
              
              if (event.type === "step" && event.step) {
                setSteps(prev => [...prev, event.step]);
              } else if (event.type === "done") {
                setSession({
                  id: event.sessionId,
                  question,
                  status: "completed",
                  createdAt: new Date().toISOString()
                });
                queryClient.invalidateQueries({ queryKey: getListAgentSessionsQueryKey() });
              } else if (event.type === "error") {
                setError(event.error);
                queryClient.invalidateQueries({ queryKey: getListAgentSessionsQueryKey() });
              }
            } catch (err) {
              console.error("Failed to parse SSE line", line, err);
            }
          }
        }
      }
    } catch (err: any) {
      if (err.name !== "AbortError") {
        setError(err.message || "An error occurred");
      }
    } finally {
      setIsRunning(false);
    }
  }, [queryClient]);

  const stopAgent = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setIsRunning(false);
  }, []);

  return {
    runAgent,
    stopAgent,
    isRunning,
    steps,
    session,
    error
  };
}
