import { useRoute } from "wouter";
import { useGetAgentSession } from "@workspace/api-client-react";
import { Layout } from "@/components/layout";
import { AgentStepCard } from "@/components/agent-step-card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { AlertCircle, Terminal } from "lucide-react";
import { format } from "date-fns";

export default function SessionView() {
  const [, params] = useRoute("/session/:id");
  const sessionId = parseInt(params?.id || "0", 10);
  
  const { data: session, isLoading, error } = useGetAgentSession(sessionId, {
    query: {
      enabled: !!sessionId,
      queryKey: [sessionId]
    }
  });

  return (
    <Layout>
      <ScrollArea className="flex-1 w-full px-4 md:px-8 py-6">
        <div className="max-w-3xl mx-auto space-y-6 pb-12">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20 text-muted-foreground animate-pulse">
              <div className="w-8 h-8 border-4 border-muted-foreground border-t-transparent rounded-full animate-spin mb-4" />
              Loading session...
            </div>
          ) : error ? (
            <div className="p-6 bg-destructive/10 border border-destructive/20 rounded-lg flex items-start gap-4 text-destructive">
              <AlertCircle className="w-6 h-6 shrink-0 mt-1" />
              <div>
                <h3 className="font-bold text-lg">Failed to load session</h3>
                <p className="opacity-90">{error instanceof Error ? error.message : "Unknown error"}</p>
              </div>
            </div>
          ) : !session ? (
            <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
              <Terminal className="w-12 h-12 mb-4 opacity-20" />
              <p>Session not found</p>
            </div>
          ) : (
            <>
              <div className="p-5 bg-card rounded-lg border border-border shadow-sm">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
                    Session #{session.id}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {format(new Date(session.createdAt), "PPP p")}
                  </div>
                </div>
                <div className="text-xl font-medium text-foreground">{session.question}</div>
                <div className="mt-4 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border bg-muted/50 text-muted-foreground border-border capitalize">
                  Status: {session.status}
                </div>
              </div>

              <div className="space-y-4 pt-4 border-t border-border/50">
                {session.steps?.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground italic font-mono">
                    No steps recorded for this session.
                  </div>
                ) : (
                  session.steps?.map((step) => (
                    <AgentStepCard key={step.id} step={step} />
                  ))
                )}
              </div>
            </>
          )}
        </div>
      </ScrollArea>
    </Layout>
  );
}
