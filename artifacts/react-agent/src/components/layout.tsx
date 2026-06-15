import { Link, useLocation } from "wouter";
import { useListAgentSessions, useDeleteAgentSession, getListAgentSessionsQueryKey } from "@workspace/api-client-react";
import { format } from "date-fns";
import { Terminal, Clock, Settings, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { data: sessions, isLoading } = useListAgentSessions();
  const deleteSession = useDeleteAgentSession();
  const queryClient = useQueryClient();

  const handleDelete = async (e: React.MouseEvent, id: number) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await deleteSession.mutateAsync({ id });
      queryClient.invalidateQueries({ queryKey: getListAgentSessionsQueryKey() });
      toast.success("Session deleted");
    } catch (error) {
      toast.error("Failed to delete session");
    }
  };

  return (
    <div className="flex h-screen w-full bg-background overflow-hidden text-foreground selection:bg-step-answer selection:text-foreground">
      {/* Sidebar */}
      <div className="w-64 border-r border-border flex flex-col bg-sidebar">
        <div className="p-4 border-b border-border flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-semibold text-lg hover:text-step-answer transition-colors">
            <Terminal className="w-5 h-5 text-step-answer" />
            <span>ReAct</span>
          </Link>
          <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
            <Link href="/">
              <Plus className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        <ScrollArea className="flex-1">
          <div className="p-2 space-y-1">
            <div className="px-2 py-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
              History
            </div>
            {isLoading ? (
              <div className="px-2 py-4 text-sm text-muted-foreground">Loading...</div>
            ) : sessions?.length === 0 ? (
              <div className="px-2 py-4 text-sm text-muted-foreground">No sessions yet</div>
            ) : (
              sessions?.map(session => (
                <Link
                  key={session.id}
                  href={`/session/${session.id}`}
                  className={`flex items-start flex-col gap-1 px-3 py-2 rounded-md transition-colors group ${
                    location === `/session/${session.id}` ? "bg-accent text-accent-foreground" : "hover:bg-muted/50 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="text-sm font-medium line-clamp-1 truncate max-w-[160px]" title={session.question}>
                      {session.question}
                    </span>
                    <button
                      onClick={(e) => handleDelete(e, session.id)}
                      className="opacity-0 group-hover:opacity-100 hover:text-destructive transition-opacity"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs opacity-70">
                    <Clock className="w-3 h-3" />
                    <span>{format(new Date(session.createdAt), "MMM d, h:mm a")}</span>
                  </div>
                </Link>
              ))
            )}
          </div>
        </ScrollArea>
        
        <div className="p-4 border-t border-border">
          <Button variant="ghost" className="w-full justify-start text-muted-foreground">
            <Settings className="w-4 h-4 mr-2" />
            Settings
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col relative overflow-hidden">
        {children}
      </div>
    </div>
  );
}
