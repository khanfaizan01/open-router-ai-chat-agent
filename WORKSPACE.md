# HY3 OpenRouter Agent - Workspace Documentation

## Overview

This project is a private ChatGPT-style agent powered by Tencent's **HY3** model via [OpenRouter](https://openrouter.ai). It features an Angular frontend with a Python FastAPI backend, providing a secure way to interact with the HY3 model while keeping your API key protected on the server.

## Architecture

```
Browser (Angular) → FastAPI (localhost:8000) → OpenRouter API → HY3 model
```

The architecture follows a client-server pattern where:
- The **Angular frontend** provides the user interface for chatting
- The **FastAPI backend** acts as a secure middleware that handles API key management
- **OpenRouter** serves as the gateway to the HY3 model
- The **HY3 model** provides the AI reasoning and responses

## Documentation Map

This repo ships several docs with distinct jobs — start with the one that fits your goal:

| Doc | Audience | What it covers |
|-----|----------|----------------|
| `README.md` | Everyone | 30-second quick start + endpoint summary |
| `docs/ONBOARDING.md` | New developers | Setup in 5 min + how to add endpoints/features |
| `WORKSPACE.md` (this file) | Developers & architects | Full architecture, data models, config, security |
| `docs/HY3-AGENT-PLAN.md` | Planners | Original feature plan and phased capabilities |
| `CLAUDE.md` | AI coding agents | Verified commands, paths, and conventions |

## Key Features

### Phase 1 (MVP) Capabilities
- **Multi-turn chat**: Back-and-forth conversation with memory of prior messages
- **Visible reasoning**: See HY3's internal "thinking" before the final answer
- **Reasoning continuity**: Follow-up questions preserve reasoning context
- **Streaming responses**: Answer appears word-by-word for a modern chat experience
- **Configurable reasoning effort**: Options for fast replies vs deep thinking
- **Model parameters**: Adjustable temperature, max tokens, top_p
- **Conversation sessions**: Start new chats, switch between recent chats
- **Secure API key handling**: Key stored only on server, never sent to browser

### Future Capabilities (Phase 2+)
- Tool calling (web search, calculators, custom functions)
- File/image input support
- Persistent chat history
- Export chat functionality

## Project Structure

```
.
├── backend/                 # Python FastAPI backend
│   ├── config.py           # Configuration management
│   ├── main.py             # Main FastAPI application
│   ├── models.py           # Data models and schemas
│   ├── openrouter_client.py # OpenRouter API client
│   ├── session_store.py    # In-memory session management
│   ├── requirements.txt    # Python dependencies
│   ├── .env.example        # Environment variable template
│   └── run.bat/run.ps1     # Startup scripts
├── frontend/               # Angular frontend
│   ├── src/
│   │   ├── app/
│   │   │   ├── core/       # Core services and models
│   │   │   ├── features/   # Feature modules (chat)
│   │   │   └── shared/     # Shared components
│   │   └── assets/
│   ├── package.json        # Node.js dependencies
│   └── angular.json        # Angular configuration
├── docs/
│   └── HY3-AGENT-PLAN.md   # Detailed project plan
├── README.md               # Quick start guide
└── WORKSPACE.md            # This file
```

## Technology Stack

### Backend
- **Python 3.11+**: Programming language
- **FastAPI**: Web framework for building APIs
- **httpx**: HTTP client library (async)
- **pydantic**: Data validation and settings management
- **python-dotenv**: Environment variable management
- **uvicorn**: ASGI server for running the application

### Frontend
- **Angular 19+**: Frontend framework
- **TypeScript**: Typed superset of JavaScript
- **Tailwind CSS**: Utility-first CSS framework
- **@angular/animations**: Animation support
- **marked**: Markdown parsing

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Health check endpoint |
| POST | `/api/sessions` | Create new chat session |
| GET | `/api/sessions` | List all sessions |
| GET | `/api/sessions/{id}` | Get session details |
| DELETE | `/api/sessions/{id}` | Delete a session |
| POST | `/api/chat` | Non-streaming chat endpoint |
| POST | `/api/chat/stream` | Streaming chat endpoint (SSE) |

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `OPENROUTER_API_KEY` | — | Your OpenRouter API key (required) |
| `OPENROUTER_MODEL` | `tencent/hy3:free` | Model identifier |
| `OPENROUTER_BASE_URL` | `https://openrouter.ai/api/v1` | OpenRouter API base URL |
| `CORS_ORIGINS` | `http://localhost:4200` | Allowed frontend origins |
| `APP_TITLE` | `HY3 Agent` | Application title |
| `APP_REFERER` | `http://localhost:4200` | Referer header value |

## Quick Start

### Prerequisites
- Python 3.11+
- Node.js 20+
- OpenRouter API key

### Backend Setup
```bash
cd backend
python -m venv venv
# Windows:
venv\Scripts\activate
# Unix/MacOS:
# source venv/bin/activate

pip install -r requirements.txt
cp .env.example .env  # then add your API key
uvicorn main:app --reload --port 8000
```

### Frontend Setup
```bash
cd frontend
npm install
ng serve
```

Open [http://localhost:4200](http://localhost:4200) in your browser.

## Security Considerations

- API key is stored only on the server in the `.env` file
- CORS is restricted to `http://localhost:4200` in development
- Rate limits apply on OpenRouter free tier
- Never commit `.env` files or API keys to version control

## UI Design

The interface follows a Copilot-style design with:
- Centered chat column on a soft gradient background
- Top bar with app title, "New chat" button, and settings gear
- Message area with user bubbles (right) and assistant bubbles (left)
- "Thinking" accordion panel below assistant messages showing reasoning trace
- Sticky input bar with send button and reasoning-effort dropdown
- Streaming with blinking cursor and three-dot typing indicator
- Dark mode default with slate-900 background and indigo/violet accents

## Data Models

### Chat Settings
```python
class ChatSettings:
    reasoning_effort: Literal["no_think", "low", "high"] = "low"
    temperature: float = 0.9  # Range: 0-2
    max_tokens: int | None = None  # Range: 1-32000
    top_p: float = 1.0  # Range: 0-1
```

### Session Management
Sessions are stored in-memory with:
- UUID-based session IDs
- Automatic title generation from first user message
- Timestamps for creation and last update
- Full conversation history including reasoning details

## Success Criteria

- Open `http://localhost:4200` and ask HY3 a question
- Watch it think and answer in real-time (streamed)
- Follow-up questions work with preserved reasoning context
- API key never appears in browser network tab

## Development Notes

### Backend Development
- Uses FastAPI for async-friendly streaming responses
- Implements Server-Sent Events (SSE) for real-time communication
- In-memory session store for temporary chat history
- Pydantic models for request/response validation

### Frontend Development
- Standalone Angular components
- Tailwind CSS for styling
- @angular/animations for smooth transitions
- Custom components for reasoning panel, typing indicator, and settings drawer

## Troubleshooting

1. **Backend not running**: Ensure `uvicorn main:app --reload --port 8000` is running
2. **CORS errors**: Check that `CORS_ORIGINS` matches your frontend URL
3. **API key issues**: Verify `OPENROUTER_API_KEY` is set in `backend/.env`
4. **Dependency issues**: Ensure Python and Node.js versions meet requirements

## Future Enhancements

1. Persistent session storage (SQLite/database)
2. File and image upload capabilities
3. Advanced tool calling integration
4. User authentication and multi-user support
5. Export/import chat functionality
6. Customizable UI themes
7. Mobile-responsive design improvements