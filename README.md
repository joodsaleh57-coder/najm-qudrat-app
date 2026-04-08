# Najm (نجم) - Qudrat Test Preparation Platform

A full-stack learning platform for preparing for the Qudrat standardized test (Saudi Arabia's general aptitude test), featuring an AI-powered adaptive learning engine.

## Architecture Overview

### Tech Stack

| Layer | Technology | Why |
|-------|-----------|-----|
| Framework | Next.js 15 (App Router) | SSR, API routes, file-based routing, Vercel-native |
| Language | TypeScript | Type safety across the stack |
| Styling | Tailwind CSS | Utility-first, RTL support, rapid UI development |
| UI Components | Custom component library | Lightweight, no unnecessary dependencies |
| Icons | Lucide React | Tree-shakeable, consistent icon set |

### Project Structure

```
src/
├── app/                  # Next.js App Router pages
│   ├── layout.tsx        # Root layout (RTL, Arabic fonts, nav)
│   ├── page.tsx          # Landing page
│   ├── globals.css       # Global styles + CSS variables
│   └── not-found.tsx     # 404 page
├── components/
│   ├── layout/           # Header, Footer, shared layout pieces
│   └── ui/               # Reusable UI primitives (Button, Card, etc.)
├── lib/
│   ├── utils.ts          # Utility functions (cn helper)
│   └── constants.ts      # App-wide constants
└── types/
    └── index.ts          # Core domain types
```

### Design Decisions

- **RTL-first**: The app is built with Arabic RTL as the default direction, with `dir="rtl"` on the root HTML element
- **Arabic typography**: Uses Noto Sans Arabic (Google Fonts) for optimal Arabic text rendering
- **CSS variables**: Theme tokens defined as CSS custom properties for future dark mode support
- **Component architecture**: Small, composable UI primitives that can be combined for complex layouts
- **Domain types**: Core types (`Question`, `UserProgress`, `TestSession`) defined early to guide future development

### Planned Phases

1. **Phase 1 (Current)**: Project foundation, landing page, component library
2. **Phase 2**: Question bank, practice mode with topic selection
3. **Phase 3**: AI adaptive engine, personalized question selection
4. **Phase 4**: Mock tests with timing, score reports
5. **Phase 5**: User accounts, progress tracking dashboard
6. **Phase 6**: Analytics, admin panel, content management

## Getting Started

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Type checking
npm run type-check

# Linting
npm run lint

# Build for production
npm run build
```

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm run lint:fix` | Fix ESLint issues |
| `npm run type-check` | Run TypeScript type checker |
| `npm run format` | Format code with Prettier |
| `npm run format:check` | Check formatting |

## License

MIT
