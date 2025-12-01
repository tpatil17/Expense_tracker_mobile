import { onCall } from "firebase-functions/v2/https";
import { defineSecret } from "firebase-functions/params";
import * as admin from "firebase-admin";
import * as logger from "firebase-functions/logger";
import { ImageAnnotatorClient } from "@google-cloud/vision";
import { saveExpensesFromReceipt } from "./handlers/SaveExpenses";
import { parseReceiptText } from "./parseReceipt";
import { enrichWithGPT } from "./lib/enrich"; // <-- plain helper (see below)

if (!admin.apps.length) admin.initializeApp();
// const db = admin.firestore(); // not needed here
const storage = admin.storage();
const vision = new ImageAnnotatorClient();

const openaiApiKey = defineSecret("OPENAI_API_KEY");

// Types that match your existing code
interface ParsedLineItem {
  name: string;
  price: number;
}
export interface ParsedReceipt {
  store: string;
  date: string | null;
  total: number | null;
  items: ParsedLineItem[];
}
interface EnrichedLineItem extends ParsedLineItem {
  quantity: number;
  category: string;
}
export interface EnrichedReceipt {
  store: string;
  date: string;
  total: number;
  items: EnrichedLineItem[];
}

export const processReceiptFromStorage = onCall(
  { secrets: [openaiApiKey], region: "us-central1" },
  async (req) => {
    const uid = req.auth?.uid;
    if (!uid) throw new Error("Not authenticated.");

    const { storagePath } = req.data as { storagePath: string };
    if (!storagePath) {
      throw new Error(
        "Missing storagePath (e.g., 'receipts/<uid>/<timestamp>.jpg')."
      );
    }

    // 1) Load image bytes from default bucket
    const bucket = storage.bucket();
    const file = bucket.file(storagePath);
    const [bytes] = await file.download();

    // 2) OCR with Cloud Vision
    const [result] = await vision.textDetection({ image: { content: bytes } });
    const ocrText = result.fullTextAnnotation?.text ?? "";
    logger.info(`OCR extracted characters: ${ocrText.length}`);

    if (!ocrText.trim()) {
      throw new Error("OCR produced empty text for the provided image.");
    }

    // 3) Parse text with your (working) parser
    const parsed = parseReceiptText(ocrText) as ParsedReceipt;

    if (!parsed.items || parsed.items.length === 0) {
      throw new Error(
        "Parser returned no items — check parseReceiptText for this receipt format."
      );
    }

    // 4) Enrich via GPT using a shared helper (plain function)
    const enriched: EnrichedReceipt = await enrichWithGPT(
      openaiApiKey.value(), // pass the actual key
      parsed
    );

    // 5) Save using your existing helper (keeps your top-level 'expenses' & 'receipts')
    await saveExpensesFromReceipt(uid, enriched);

    // 6) Return enriched for client UI
    return enriched;
  }
);
