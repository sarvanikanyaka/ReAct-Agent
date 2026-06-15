import OpenAI from "openai";
import { logger } from "./logger";

if (!process.env.OPENAI_API_KEY) {
  throw new Error("OPENAI_API_KEY must be set.");
}

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export type StepType = "thought" | "action" | "observation" | "answer";

export interface ReActStep {
  type: StepType;
  content: string;
  tool?: string;
  toolInput?: string;
}

const SYSTEM_PROMPT = `You are a ReAct (Reasoning + Acting) AI agent. You answer questions by reasoning step by step and using tools when needed.

You MUST respond using ONLY the following strict format. Each response is ONE step only.

For reasoning:
Thought: <your reasoning about what to do next>

For using a tool:
Action: search
Action Input: <your search query>

For providing the final answer:
Answer: <your complete, accurate final answer>

Rules:
- Start with a Thought
- After an Observation, decide whether to search again or provide the Answer
- Never skip steps
- The Answer should be comprehensive and directly address the question
- Use search to find factual information, current events, or specific data
- Maximum 8 iterations before you must provide an Answer`;

const SEARCH_PROMPT = `You are a search result simulator. Given a search query, provide realistic, factual, and helpful search results as if you were a web search engine. Include key facts, dates, and relevant details. Keep results concise but informative (2-3 short paragraphs).`;

async function simulateSearch(query: string): Promise<string> {
  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    max_tokens: 500,
    messages: [
      { role: "system", content: SEARCH_PROMPT },
      { role: "user", content: `Search query: ${query}` },
    ],
  });
  return response.choices[0]?.message?.content ?? "No results found.";
}

export async function* runReActAgent(
  question: string
): AsyncGenerator<ReActStep> {
  const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
    { role: "system", content: SYSTEM_PROMPT },
    { role: "user", content: `Question: ${question}` },
  ];

  const MAX_ITERATIONS = 8;

  for (let i = 0; i < MAX_ITERATIONS; i++) {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      max_tokens: 800,
      messages,
    });

    const raw = response.choices[0]?.message?.content?.trim() ?? "";
    messages.push({ role: "assistant", content: raw });

    logger.debug({ raw, iteration: i }, "ReAct agent raw response");

    // Parse Answer
    if (raw.startsWith("Answer:")) {
      const content = raw.slice("Answer:".length).trim();
      yield { type: "answer", content };
      return;
    }

    // Parse Thought + optional Action block
    const thoughtMatch = raw.match(/^Thought:\s*([\s\S]*?)(?=\nAction:|$)/i);
    const actionMatch = raw.match(/Action:\s*(\w+)\s*\nAction Input:\s*([\s\S]*?)$/im);

    if (thoughtMatch) {
      yield {
        type: "thought",
        content: thoughtMatch[1].trim(),
      };
    }

    if (actionMatch) {
      const tool = actionMatch[1].trim().toLowerCase();
      const toolInput = actionMatch[2].trim();

      yield {
        type: "action",
        content: `Using tool: ${tool}`,
        tool,
        toolInput,
      };

      // Execute the tool
      let observation: string;
      if (tool === "search") {
        observation = await simulateSearch(toolInput);
      } else {
        observation = `Unknown tool: ${tool}`;
      }

      yield {
        type: "observation",
        content: observation,
      };

      messages.push({
        role: "user",
        content: `Observation: ${observation}`,
      });
    } else if (!thoughtMatch) {
      // Unparseable — treat as a thought
      yield { type: "thought", content: raw };
    }
  }

  // Fallback if max iterations reached
  const finalResponse = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    max_tokens: 800,
    messages: [
      ...messages,
      {
        role: "user",
        content:
          "Based on everything you have gathered, provide your final Answer now.",
      },
    ],
  });
  const finalRaw =
    finalResponse.choices[0]?.message?.content?.trim() ?? "Unable to determine an answer.";
  const answerContent = finalRaw.startsWith("Answer:")
    ? finalRaw.slice("Answer:".length).trim()
    : finalRaw;

  yield { type: "answer", content: answerContent };
}
