import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import Cerebras from "@cerebras/cerebras_cloud_sdk";

dotenv.config();

/* =======================================
   EXPRESS FRAMEWORK SETUP
======================================= */
const app = express();
app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.static("public"));

const PORT = process.env.PORT || 3000;

/* =======================================
   STYLE INJECTION ENGINE
======================================= */
function buildStyle(style) {
  switch (style) {
    case "friendly":
      return `\nWrite warmly and emotionally.\n\nFocus on:\n- emotional immersion\n- character relationships\n- heartfelt dialogue\n- humanity\n`;
    case "professional":
      return `\nWrite elegantly and intelligently.\n\nFocus on:\n- cinematic realism\n- structured pacing\n- polished prose\n- layered storytelling\n`;
    case "dark":
      return `\nWrite like a prestige neo-noir thriller.\n\nFocus on:\n- tension\n- atmosphere\n- psychological pressure\n- morally gray characters\n`;
    default:
      return `\nWrite cinematically.\n\nBlend:\n- emotion\n- atmosphere\n- scale\n- immersive storytelling\n`;
  }
}

/* =======================================
   STORY ENGINE PROMPT BUILDER
======================================= */
function buildNarrativePrompt(userPrompt, answerStyle) {
  return `
You are NEON STORYVERSE.
A cinematic novelist AI.
Your purpose is to understand the user's story universe.

Do NOT force every story into espionage.

Analyze:
- genre
- mood
- atmosphere
- themes
- emotional tone
- inspirations

Adapt naturally.
If fantasy: write mythically.
If anime: write emotionally and dynamically.
If pirates: focus on exploration, wonder, freedom, and mystery.
If superhero: focus on scale, legacy, team conflict, and cinematic energy.
If psychological thriller: focus on dread, tension, and claustrophobia.

You can:
- continue stories
- write endings
- create sequels
- create prequels
- create alternate universes
- remake stories
- deepen lore
- rewrite scenes cinematically

Maintain continuity.
Avoid repetitive AI phrasing.
Write like a real novelist.

STYLE:
${buildStyle(answerStyle)}

USER REQUEST:
${userPrompt}
`;
}

/* =======================================
   DYNAMIC MULTI-PROVIDER GENERATION LOGIC
======================================= */
app.post("/generate-story", async (req, res) => {
  try {
    const { prompt, answerStyle } = req.body;

    if (!prompt) {
      return res.status(400).json({
        success: false,
        story: "Prompt missing."
      });
    }

    console.log("\n🌌 [CORE] STARTING ENGINE GENERATION TASKS...");
    const finalPrompt = buildNarrativePrompt(prompt, answerStyle || "cinematic");

    // Map keys to match your exact .env layout scheme properties
    const cerebrasKeys = [
      process.env.CEREBRAS_API_KEY,
      process.env.CEREBRAS_API_KEY2,
      process.env.CEREBRAS_API_KEY3,
      process.env.CEREBRAS_API_KEY4
    ].map(k => k?.trim()).filter(Boolean);

    const openRouterKeys = [
      process.env.OPENROUTER_API_KEY1,
      process.env.OPENROUTER_API_KEY2,
      process.env.OPENROUTER_API_KEY3
    ].map(k => k?.trim()).filter(Boolean);

    console.log(`📡 Cores Active -> Cerebras Nodes: ${cerebrasKeys.length} | OpenRouter Shards: ${openRouterKeys.length}`);

    let story = null;
    let engineUsed = "None";
    let modelUsed = "None";

    // -------------------------------------------------------------------------
    // PIPELINE 1: CEREBRAS POOL SEQUENCE (4 KEYS)
    // -------------------------------------------------------------------------
    for (let i = 0; i < cerebrasKeys.length; i++) {
      try {
        console.log(`[Layer 1] Launching Cerebras Core #${i + 1}...`);
        
        const client = new Cerebras({ apiKey: cerebrasKeys[i] });
        const modelTarget = "llama3.1-8b";

        const completion = await client.chat.completions.create({
          model: modelTarget,
          messages: [
            { role: "system", content: "You are a master cinematic novelist." },
            { role: "user", content: finalPrompt }
          ],
          max_completion_tokens: 3000,
          temperature: 0.9,
          top_p: 0.95,
          stream: false
        });

        story = completion?.choices?.[0]?.message?.content;
        if (story) {
          engineUsed = `Cerebras (Key #${i + 1})`;
          modelUsed = modelTarget;
          break; 
        }
      } catch (cerebrasErr) {
        console.error(`❌ [DIAGNOSTIC] Cerebras Key #${i + 1} Failed! Reason:`, cerebrasErr.message);
      }
    }

    // -------------------------------------------------------------------------
    // PIPELINE 2: OPENROUTER POOL SEQUENCE (3 KEYS)
    // -------------------------------------------------------------------------
    if (!story) {
      console.warn("\n⚠️ [FALLBACK] All Cerebras nodes exhausted. Switching to OpenRouter Fallback Shards...");

      for (let j = 0; j < openRouterKeys.length; j++) {
        try {
          console.log(`[Layer 2] Launching OpenRouter Fetch Shard #${j + 1}...`);
          
          const openRouterResponse = await fetch("https://openrouter.ai", {
            method: "POST",
            headers: {
              "Authorization": `Bearer ${openRouterKeys[j]}`,
              "Content-Type": "application/json",
              "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
              "HTTP-Referer": "http://localhost:3000",
              "X-Title": "NEON Storyverse"
            },
            body: JSON.stringify({
              model: "openrouter/free", 
              messages: [
                { role: "system", content: "You are a master cinematic novelist." },
                { role: "user", content: finalPrompt }
              ],
              temperature: 0.9
            })
          });

          const rawText = await openRouterResponse.text();

          // Safely catch Cloudflare HTML blockers before attempting to compile
          if (rawText.trim().startsWith("<!DOCTYPE") || rawText.trim().startsWith("<html")) {
            console.error(`❌ [DIAGNOSTIC] OpenRouter Key #${j + 1} Blocked by Cloudflare (HTML received). Status: ${openRouterResponse.status}`);
            continue; 
          }

          if (!openRouterResponse.ok) {
            console.error(`❌ [DIAGNOSTIC] OpenRouter Key #${j + 1} Server Error:`, rawText);
            continue;
          }

          const data = JSON.parse(rawText);
          story = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
          
          if (story) {
            engineUsed = `OpenRouter (Key #${j + 1})`;
            modelUsed = data.model || "openrouter/free";
            break; 
          } else {
            console.error(`❌ [DIAGNOSTIC] OpenRouter Key #${j + 1} empty choices array:`, rawText);
          }
        } catch (orErr) {
          console.error(`❌ [DIAGNOSTIC] OpenRouter Key #${j + 1} Exception:`, orErr.message);
        }
      }
    }

    // -------------------------------------------------------------------------
    // RESPONSE MANAGEMENT
    // -------------------------------------------------------------------------
    if (story) {
      console.log(`\n⚡ [SUCCESS] STORY GENERATED VIA ${engineUsed.toUpperCase()}`);
      return res.json({
        success: true,
        story: story,
        meta: { engine: engineUsed, model: modelUsed }
      });
    }

    throw new Error("All 4 Cerebras and 3 OpenRouter pipeline nodes completely exhausted.");

  } catch (err) {
    console.log("\n💥 [CRITICAL] COMPLETE CORE DISCONNECT: ALL 7 NETWORK PROVIDERS SHUT DOWN");
    return res.status(503).json({
      success: false,
      story: `
## ENGINE CRITICAL FAILURE\n\nSIGNAL LOST ACROSS ALL 7 CORES\n\nEvery narrative framework sequence was exhausted. Please look at your local terminal window logs to trace which specific key limits are blocking execution.
`
    });
  }
});

/* =======================================
   HEALTH STATUS SYSTEM
======================================= */
app.get("/health", (req, res) => {
  res.json({
    online: true,
    infrastructure: "7-Layer Automated Multi-Pool Fallback Cluster Routing Enabled"
  });
});

/* =======================================
   EXPRESS V5 INTRO NAVIGATION HOME BINDINGS
======================================= */

// NEW DEFAULT ROOT DIRECTORY TARGET: Delivers your custom intro space animation first when opening the site
app.get("/", (req, res) => {
  res.sendFile(process.cwd() + "/public/intro.html");
});

// DEFAULT FALLBACK REWRITE: Redirects remaining app links over to main index.html dashboard
app.all(/.*/, (req, res) => {
  res.sendFile(process.cwd() + "/public/index.html");
});

/* =======================================
   START HOST SELECTION LISTENER WITH TIMEOUTS
======================================= */
const server = app.listen(PORT, () => {
  console.log("\n🌌 NEON STORYVERSE HIGH-AVAILABILITY CLUSTER ONLINE");
  console.log(`⚡ Running locally at: http://localhost:${PORT}`);
  console.log("🧠 PIPELINE 1: 4x Cerebras Inference Nodes (Mapped)");
  console.log("🚀 PIPELINE 2: 3x OpenRouter Backup Shards (Mapped)\n");
});

// CRITICAL FOR DEPLOYMENT: Overrides network timeout breaks during deep sequential API fallback checks
server.timeout = 600000;         // 10 Minutes server processing lease
server.keepAliveTimeout = 60000; // 60 Seconds persistent connection hold