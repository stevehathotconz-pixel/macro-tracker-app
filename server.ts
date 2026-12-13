import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === "production";

interface EstimateRequestBody {
  imageBase64?: string;
  mimeType?: string;
  grams?: number;
  notes?: string;
}

interface MacroEstimate {
  name: string;
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
  notes?: string;
}

function getGenAIClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

async function startServer() {
  const app = express();

  app.use(express.json({ limit: "10mb" }));

  app.use("/api", (req: Request, res: Response, next) => {
    res.header("Access-Control-Allow-Origin", "*");
    res.header("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.header("Access-Control-Allow-Headers", "Content-Type");
    if (req.method === "OPTIONS") {
      res.sendStatus(204);
      return;
    }
    next();
  });

  app.post("/api/estimate", async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as EstimateRequestBody;
    const imageBase64 = typeof body.imageBase64 === "string" ? body.imageBase64.trim() : "";
    const mimeType = typeof body.mimeType === "string" && body.mimeType.startsWith("image/")
      ? body.mimeType
      : "image/jpeg";
    const grams = typeof body.grams === "number" && Number.isFinite(body.grams) && body.grams > 0
      ? Math.min(10000, Math.round(body.grams))
      : null;
    const notes = typeof body.notes === "string" ? body.notes.trim().slice(0, 300) : "";

    if (!imageBase64 && !notes) {
      res.status(400).json({ error: "Please provide a meal photo or food description." });
      return;
    }

    const ai = getGenAIClient();
    if (!ai) {
      res.status(503).json({
        error: "Gemini API key is not configured. Add GEMINI_API_KEY in Settings > Secrets.",
      });
      return;
    }

    try {
      const promptParts: string[] = [
        "Analyze this meal, food item, or nutrition label and estimate realistic total macronutrients.",
      ];
      if (grams !== null) {
        promptParts.push(`Measured portion weight: ${grams}g. Scale nutrition accurately to this total weight.`);
      }
      if (notes) {
        promptParts.push(`Additional user context: "${notes}".`);
      }
      promptParts.push(
        "Return a concise descriptive meal name and realistic numeric totals for calories (kcal), protein (g), fat (g), and carbs (g)."
      );

      const parts: Array<{ inlineData: { mimeType: string; data: string } } | { text: string }> = [];
      if (imageBase64) {
        parts.push({
          inlineData: {
            mimeType,
            data: imageBase64,
          },
        });
      }
      parts.push({ text: promptParts.join(" ") });

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: { parts },
        config: {
          systemInstruction:
            "You are a precision sports nutritionist and dietitian. Estimate calories and macronutrients accurately from meal photos, nutrition labels, and portion weights. If a nutrition label shows Energy in kJ without kcal, convert kJ to kcal (kJ / 4.184). Round kcal to whole numbers and protein/fat/carbs to 1 decimal place.",
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              name: {
                type: Type.STRING,
                description: "Concise, clear food or meal title (e.g., '200g Grilled Salmon & Rice').",
              },
              kcal: {
                type: Type.NUMBER,
                description: "Estimated total calories in kcal.",
              },
              protein: {
                type: Type.NUMBER,
                description: "Estimated protein in grams.",
              },
              fat: {
                type: Type.NUMBER,
                description: "Estimated fat in grams.",
              },
              carbs: {
                type: Type.NUMBER,
                description: "Estimated carbohydrates in grams.",
              },
              notes: {
                type: Type.STRING,
                description: "Brief 1-sentence assumption note (e.g., portion or cooking oil estimate).",
              },
            },
            required: ["name", "kcal", "protein", "fat", "carbs"],
          },
        },
      });

      const rawText = (response.text ?? "").trim();
      if (!rawText) {
        res.status(502).json({ error: "Model returned an empty response. Please try again." });
        return;
      }

      const parsed = JSON.parse(rawText) as Partial<MacroEstimate>;
      const result: MacroEstimate = {
        name: typeof parsed.name === "string" && parsed.name.trim() ? parsed.name.trim() : "Estimated Meal",
        kcal: Math.max(0, Math.round(Number(parsed.kcal) || 0)),
        protein: Math.max(0, Math.round((Number(parsed.protein) || 0) * 10) / 10),
        fat: Math.max(0, Math.round((Number(parsed.fat) || 0) * 10) / 10),
        carbs: Math.max(0, Math.round((Number(parsed.carbs) || 0) * 10) / 10),
        notes: typeof parsed.notes === "string" ? parsed.notes.trim() : undefined,
      };

      res.json(result);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to estimate macros.";
      const status =
        typeof err === "object" && err !== null && "status" in err && typeof (err as { status: unknown }).status === "number"
          ? (err as { status: number }).status
          : 500;
      console.error("Macro estimation error:", err);
      res.status(status >= 400 && status < 600 ? status : 500).json({ error: message });
    }
  });

  app.post("/api/estimate-label", async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as { imageBase64?: string; mimeType?: string; notes?: string };
    const imageBase64 = typeof body.imageBase64 === "string" ? body.imageBase64.trim() : "";
    const mimeType = typeof body.mimeType === "string" && body.mimeType.startsWith("image/")
      ? body.mimeType
      : "image/jpeg";
    const notes = typeof body.notes === "string" ? body.notes.trim().slice(0, 200) : "";

    if (!imageBase64) {
      res.status(400).json({ error: "Please upload a photo of a nutrition panel." });
      return;
    }

    const ai = getGenAIClient();
    if (!ai) {
      res.status(503).json({
        error: "Gemini API key is not configured. Add GEMINI_API_KEY in Settings > Secrets.",
      });
      return;
    }

    try {
      const promptParts = [
        "Read this nutrition information panel and extract the nutrition values per 100g (or per 100ml).",
        "If only a per-serving column is shown with a serving weight in grams/ml, calculate the equivalent per 100g values.",
        "If Energy is only shown in kJ (kilojoules), convert to kcal by dividing kJ by 4.184.",
      ];
      if (notes) {
        promptParts.push(`Item name or user note: "${notes}".`);
      }

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: {
          parts: [
            { inlineData: { mimeType, data: imageBase64 } },
            { text: promptParts.join(" ") },
          ],
        },
        config: {
          systemInstruction:
            "You extract structured per-100g nutrition panel data accurately. Always return energy in kcal (never kJ; convert kJ / 4.184 when needed). Return Carbohydrate (total) rather than sugars unless only total carbs is shown. Round kcalPer100g to 1 decimal place and macro grams to 1 decimal place.",
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              name: {
                type: Type.STRING,
                description: "Short ingredient/product name (if visible or inferred from context, e.g., 'Greek Yogurt').",
              },
              kcalPer100g: {
                type: Type.NUMBER,
                description: "Calories in kcal per 100g (or 100ml).",
              },
              proteinPer100g: {
                type: Type.NUMBER,
                description: "Protein in grams per 100g (or 100ml).",
              },
              fatPer100g: {
                type: Type.NUMBER,
                description: "Total fat in grams per 100g (or 100ml).",
              },
              carbsPer100g: {
                type: Type.NUMBER,
                description: "Total carbohydrates in grams per 100g (or 100ml).",
              },
              notes: {
                type: Type.STRING,
                description: "Brief note on how values were read or converted (e.g. 'Read from per 100g column; 1520 kJ -> 363 kcal').",
              },
            },
            required: ["name", "kcalPer100g", "proteinPer100g", "fatPer100g", "carbsPer100g"],
          },
        },
      });

      const rawText = (response.text ?? "").trim();
      if (!rawText) {
        res.status(502).json({ error: "Model returned an empty response. Please try again." });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        name?: string;
        kcalPer100g?: number;
        proteinPer100g?: number;
        fatPer100g?: number;
        carbsPer100g?: number;
        notes?: string;
      };

      res.json({
        name: typeof parsed.name === "string" && parsed.name.trim() ? parsed.name.trim() : notes || "Scanned Item",
        kcalPer100g: Math.max(0, Math.round((Number(parsed.kcalPer100g) || 0) * 10) / 10),
        proteinPer100g: Math.max(0, Math.round((Number(parsed.proteinPer100g) || 0) * 10) / 10),
        fatPer100g: Math.max(0, Math.round((Number(parsed.fatPer100g) || 0) * 10) / 10),
        carbsPer100g: Math.max(0, Math.round((Number(parsed.carbsPer100g) || 0) * 10) / 10),
        notes: typeof parsed.notes === "string" ? parsed.notes.trim() : undefined,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to read nutrition panel.";
      const status =
        typeof err === "object" && err !== null && "status" in err && typeof (err as { status: unknown }).status === "number"
          ? (err as { status: number }).status
          : 500;
      console.error("Nutrition label scan error:", err);
      res.status(status >= 400 && status < 600 ? status : 500).json({ error: message });
    }
  });

  if (isProduction) {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("/{*splat}", (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
