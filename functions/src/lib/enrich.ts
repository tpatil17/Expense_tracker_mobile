import { OpenAI } from "openai";
import * as logger from "firebase-functions/logger";
import { FIXED_CATEGORIES, ExpenseCategory } from "../config/fixedCategories";

type ParsedLineItem = { name: string; price: number };
export type ParsedReceipt = {
  store: string;
  date: string | null;
  total: number | null;
  items: ParsedLineItem[];
};
type EnrichedLineItem = ParsedLineItem & { quantity: number; category: string };
export type EnrichedReceipt = {
  store: string;
  date: string;   // normalized string
  total: number;  // normalized number
  items: EnrichedLineItem[];
};

/**
 * Pure helper: do NOT export as a Firebase handler.
 * Usable from any server code (callables, HTTP handlers, or other functions).
 */
export async function enrichWithGPT(
  apiKey: string,
  parsed: ParsedReceipt
): Promise<EnrichedReceipt> {
  const { store, date, total, items } = parsed;

  const itemList = items
    .map((i) => `- ${i.name}: $${Number(i.price).toFixed(2)}`)
    .join("\n");

  logger.info("🧾 Receipt (pre-enrich):", { store, date, total, items: items.length });

  const openai = new OpenAI({ apiKey });

  // Use "tools" (function calling) in the new OpenAI SDK
  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    tool_choice: "auto",
    tools: [
      {
        type: "function",
        function: {
          name: "enrich_receipt",
          description:
            "Enriches a parsed receipt with quantity and category. Category must be picked from FIXED_CATEGORIES.",
          parameters: {
            type: "object",
            properties: {
              store: { type: "string" },
              date: { type: "string" },
              total: { type: "number" },
              items: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    name: { type: "string" },
                    price: { type: "number" },
                    quantity: { type: "number" },
                    category: { type: "string", enum: FIXED_CATEGORIES as unknown as string[] }
                  },
                  required: ["name", "price", "quantity", "category"]
                }
              }
            },
            required: ["store", "date", "total", "items"]
          }
        }
      }
    ],
    messages: [
      {
        role: "user",
        content: `
Here is a receipt:

- Store: ${store}
- Date: ${date ?? "unknown"}
- Total: ${total ?? 0}
- Items:
${itemList}

Enrich each item with quantity and a category chosen strictly from this list:
${FIXED_CATEGORIES.join(", ")}
`.trim()
      }
    ]
  });

  // SAFELY read the function-call result for new OpenAI SDK typings
  const toolCall = response.choices[0]?.message?.tool_calls?.find(
    (c) => (c as any).type === "function" && (c as any).function?.name === "enrich_receipt"
  ) as any;

  if (!toolCall || !toolCall.function?.arguments) {
    throw new Error("No structured output returned by GPT.");
  }

  const enriched = JSON.parse(toolCall.function.arguments) as EnrichedReceipt;

  // Guard rails: normalize and clamp categories
  enriched.items = enriched.items.map((it) => {
    const cat = (it.category || "Other") as ExpenseCategory;
    return {
      ...it,
      quantity: Number(it.quantity || 1),
      category: (FIXED_CATEGORIES.includes(cat) ? cat : "Other")
    };
  });

  // Normalize top-level fields
  enriched.store = enriched.store || store || "Unknown";
  enriched.date = enriched.date || date || new Date().toISOString().slice(0, 10);
  enriched.total = Number(enriched.total ?? total ?? 0);

  logger.info("✅ Enriched receipt:", enriched);
  return enriched;
}
