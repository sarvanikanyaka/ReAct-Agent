import { useState } from "react";
import { useAgentStream } from "@/hooks/use-agent-stream";
import { AgentStepCard } from "@/components/agent-step-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Terminal, Send, Square, AlertCircle } from "lucide-react";
import { Layout } from "@/components/layout";

export default function Home() {
  const [question, setQuestion] = useState("");
  const { runAgent, stopAgent, isRunning, steps, error } = useAgentStream();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim() || isRunning) return;
    runAgent(question.trim());
  };

  return (
    <Layout>
      {steps.length === 0 && !isRunning && !error ? (
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center animate-in fade-in duration-700">
          <div className="w-16 h-16 rounded-full bg-step-answer/10 flex items-center justify-center mb-6">
            <Terminal className="w-8 h-8 text-step-answer" />
          </div>
          <h1 className="text-3xl font-bold text-foreground mb-2">ReAct Agent</h1>
          <p className="text-muted-foreground max-w-md mb-8">
            Ask a complex question. Watch the agent think, use tools, observe results, and reason its way to the answer.
          </p>
          <div className="w-full max-w-lg space-y-2 text-left">
            <div className="text-xs text-muted-foreground uppercase tracking-wider mb-3">Try asking:</div>
            {[
              "What is the weather in Tokyo right now?",
              "Who won the last World Series and what was the score?",
              "What is the current stock price of Apple?"
            ].map(q => (
              <button
                key={q}
                onClick={() => setQuestion(q)}
                className="block w-full p-3 text-sm bg-card hover:bg-accent border border-border rounded-md transition-colors text-left"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <ScrollArea className="flex-1 w-full px-4 md:px-8 py-6">
          <div className="max-w-3xl mx-auto space-y-6 pb-32">
            <div className="p-4 bg-muted/30 rounded-lg border border-border">
              <div className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Question</div>
              <div className="text-lg font-medium">{question}</div>
            </div>

            <div className="space-y-4">
              {steps.map((step, idx) => (
                <AgentStepCard 
                  key={step.id || idx} 
                  step={step} 
                  isStreaming={isRunning && idx === steps.length - 1} 
                />
              ))}
              
              {error && (
                <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg flex items-start gap-3 text-destructive animate-in fade-in">
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold">Error</div>
                    <div className="text-sm opacity-90">{error}</div>
                  </div>
                </div>
              )}

              {isRunning && steps.length > 0 && steps[steps.length - 1].type !== "answer" && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground py-4 animate-pulse">
                  <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  Thinking...
                </div>
              )}
            </div>
          </div>
        </ScrollArea>
      )}

      {/* Input Area */}
      <div className="absolute bottom-0 left-0 right-0 p-4 bg-background/80 backdrop-blur-md border-t border-border">
        <div className="max-w-3xl mx-auto">
          <form onSubmit={handleSubmit} className="relative flex items-center">
            <Input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask the agent anything..."
              className="pr-24 h-14 text-base bg-card border-border focus-visible:ring-step-answer shadow-lg font-sans rounded-xl"
              disabled={isRunning}
            />
            <div className="absolute right-2 flex items-center">
              {isRunning ? (
                <Button 
                  type="button" 
                  variant="destructive" 
                  size="sm" 
                  onClick={stopAgent}
                  className="h-10 px-4 rounded-lg font-medium"
                >
                  <Square className="w-4 h-4 mr-2 fill-current" />
                  Stop
                </Button>
              ) : (
                <Button 
                  type="submit" 
                  size="sm" 
                  disabled={!question.trim()}
                  className="h-10 px-4 rounded-lg bg-step-answer text-step-answer-foreground hover:bg-step-answer/90 font-medium transition-all"
                >
                  <Send className="w-4 h-4 mr-2" />
                  Run
                </Button>
              )}
            </div>
          </form>
        </div>
      </div>
    </Layout>
  );
}
