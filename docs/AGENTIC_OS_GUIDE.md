# Agentic OS — Explained in Plain English

A friendly, layman-level guide to the new "agentic operating system" terminology,
what the words mean, and how you could actually build one — using **this project**
(your HY3 chat app) as the running example.

---

## 1. What is a "normal OS" vs an "Agentic OS"?

**Traditional OS (Windows, macOS, Linux)**
Think of your normal operating system as a **toolbox with a strict rulebook**. You,
the human, decide every step: click File → Save, then open a browser, then copy this
to that folder. The OS just *executes* your commands. It does what you say, literally,
the moment you say it. It has no initiative.

**Agentic OS**
An *agentic* operating system is an OS where **the AI is a co-pilot that can act on
its own**. You give it a *goal* ("book me the cheapest flight to London for next
week"), and the system **plans**, **decides which tools to use**, **executes steps**,
**checks the result**, and **retries if something fails** — mostly without you
micro-managing every click.

> Analogy: A normal OS is like a microwave — you press the buttons. An agentic OS is
> like a personal chef — you say "make dinner," and it figures out the recipe, grabs
> ingredients, cooks, and tells you when it's ready (and asks if it's out of salt).

Your current HY3 app is a **chatbot**, not yet an agentic OS: it answers questions
but doesn't *do* things in the world or chain multi-step actions by itself. The rest
of this guide shows the vocabulary you'd use to turn it into one.

---

## 2. The new terminology (the glossary)

Below are the buzzwords you'll hear, each with a one-line plain meaning and how it
maps to this project.

| Term | Plain-English meaning | In *this* HY3 app |
|---|---|---|
| **Agent** | An AI that is given a goal and can take actions to achieve it (not just chat). | Today: just the chat model. To become an agent, HY3 would be allowed to *call tools* and act. |
| **Agentic OS / Agent Runtime** | The "operating system" that hosts agents: gives them memory, tools, scheduling, and safety. | `backend/main.py` + `openrouter_client.py` + `session_store.py` are the *seed* of one. |
| **LLM / Model** (the "brain") | The reasoning engine that reads text and writes text. | `tencent/hy3:free` via OpenRouter. |
| **Tool / Function / Skill** | A capability the agent can call — like a function in code (search the web, run SQL, send email). | Not yet built. Phase 2 of `HY3-AGENT-PLAN.md` lists "Tool calling." |
| **Tool calling / Function calling** | The model outputs a structured request like `get_weather(city="Paris")` that your code runs. | Would live in `openrouter_client.py` (HY3 supports `tools`/`tool_choice`). |
| **Orchestrator / Planner** | The part that breaks a big goal into steps and decides what to do next. | Could be a system prompt + a loop in `main.py`. |
| **Memory** | What the agent remembers across steps/turns (short-term = current chat; long-term = saved facts). | `session_store.py` is short-term only (lost on restart). Long-term is a "future enhancement." |
| **Context window** | The model's "working memory" — how much text it can see at once. | Bounded by `max_tokens` / history length in `models.py`. |
| **Reasoning / Thinking trace** | The model's private step-by-step thoughts before the answer. | Already shown via the `reasoning-panel` component! |
| **MCP (Model Context Protocol)** | A standard way for an AI to connect to external tools/data sources (like USB for AI). | Not used yet; a future integration path. |
| **RAG (Retrieval-Augmented Generation)** | Let the model look up your own files/docs before answering. | Not yet; would add a "search my docs" tool. |
| **Workflow / Multi-agent** | Several specialized agents handing work to each other (e.g., a "researcher" + a "writer"). | Single agent today; multi-agent is a scale-up. |
| **Guardrails / Safety** | Rules that stop the agent from doing dangerous or off-task things. | Currently just CORS + server-side key. |
| **Human-in-the-loop (HITL)** | Pausing to ask a human before a risky action (e.g., "Send this email? Yes/No"). | A UI pattern you'd add (confirm button). |
| **Autonomy level** | How much the agent does without asking (low = ask often; high = act freely). | Today: zero autonomy (it only answers). |
| **Observability / Tracing** | Logging every step the agent took so you can debug it. | Would build on the existing reasoning panel. |

---

## 3. The mental model: a "loop," not a "prompt"

A normal chatbot is **one shot**: you type → model replies → done.

An agentic OS runs a **loop** (often called the *agentic loop*):

```
   ┌─────────────────────────────────────────────┐
   │  1. THINK   : read goal + memory             │
   │  2. PLAN    : pick next action / tool        │
   │  3. ACT     : call a tool (or reply)         │
   │  4. OBSERVE : read the tool's result         │
   │  5. REPEAT  : until the goal is done         │
   └─────────────────────────────────────────────┘
```

> Plain analogy: it's like a person solving a puzzle. They look at the board
> (observe), decide which piece to try (plan), place it (act), see if it fits
> (observe), and repeat until the puzzle is complete.

The key difference from your current app: **step 3 (ACT)**. Your app only *talks*.
An agentic OS *does*.

---

## 4. How you'd actually build one (concrete steps)

Using this repo as the foundation, here's a realistic build path:

### Step A — Give the model "hands" (tools)
Define tools as Python functions and tell HY3 about them.

```python
# backend/tools.py  (new file)
def get_weather(city: str) -> str:
    # pretend we call a weather API
    return f"It is 18°C and sunny in {city}."

TOOLS = [
    {
        "type": "function",
        "function": {
            "name": "get_weather",
            "description": "Get the current weather for a city",
            "parameters": {
                "type": "object",
                "properties": {"city": {"type": "string"}},
                "required": ["city"],
            },
        },
    }
]
```

Then in `openrouter_client.py`, pass `tools=TOOLS` and let HY3 reply with a
`tool_calls` block instead of plain text.

### Step B — Run the agentic loop (orchestrator)
In `main.py`, instead of returning the model's first reply, you **execute the tool**
and feed the result *back* into the model, looping until it gives a final answer.

```python
# simplified idea
messages = [{"role": "user", "content": user_goal}]
while True:
    reply = await openrouter.chat_completions(messages, tools=TOOLS)
    if reply.has_tool_calls:
        result = run_tool(reply.tool_calls)   # ACT
        messages.append(result)               # OBSERVE
        continue                              # REPEAT
    return reply.text                         # goal done
```

### Step C — Add memory beyond one chat
Swap `session_store.py` (in-memory) for something persistent (SQLite or a vector
store) so the agent remembers facts across restarts — that's the "long-term memory."

### Step D — Add safety (guardrails + HITL)
Before the agent sends an email or deletes a file, show a **confirm button** in the
Angular UI. That's "human-in-the-loop." Restrict which tools are allowed per
autonomy level.

### Step E — Observe it
Log each think/plan/act/observe step and show it in a panel (extend the existing
`reasoning-panel`). This is "observability."

---

## 5. Worked example — turning "what's the weather?" into an agent

**Today (chatbot mode):**
> You: "What's the weather in Paris?"
> HY3: "I can't check live weather, but generally Paris is mild in spring." *(guesses)*

**Agentic OS mode:**
> You: "What's the weather in Paris?"
> 1. THINK: The user wants live weather → I need the `get_weather` tool.
> 2. PLAN: Call `get_weather(city="Paris")`.
> 3. ACT: backend runs `get_weather` → returns `"18°C, sunny"`.
> 4. OBSERVE: I have real data now.
> 5. REPLY: "It's 18°C and sunny in Paris right now." *(fact, not guess)*

Same question, but now the system **did something** instead of guessing. That one
change — *acting through a tool and feeding the result back* — is the heart of an
agentic OS.

---

## 6. One-paragraph summary

An **agentic OS** is an operating system where the AI doesn't just answer — it
**plans and acts** to reach a goal, using **tools**, guided by **memory** and
**guardrails**, and (when needed) checks with a **human**. The vocabulary
(agent, tool calling, orchestrator, MCP, RAG, memory, HITL) is just names for the
parts of that "think → plan → act → observe → repeat" loop. Your HY3 chat app is
already 80% of the foundation: it has the model, the backend, streaming, reasoning
display, and sessions. Adding **tool calling + a loop + memory** is what upgrades it
from "a chatbot" to "an agentic OS."

---

## 7. Where this fits with the existing docs

- Want the big-picture architecture? See [`HY3-AGENT-PLAN.md`](HY3-AGENT-PLAN.md).
- Want to run it locally? See [`ONBOARDING.md`](ONBOARDING.md).
- The "Tool calling" and "persistent history" items mentioned above are already
  listed as **Phase 2+** in `HY3-AGENT-PLAN.md` — so this guide is essentially the
  conceptual bridge from the current Phase 1 chatbot to that Phase 2 agentic system.
