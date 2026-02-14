# Getting Started with Org Sync Web UI

Welcome to the colorful, delightful Org Sync dashboard! 🎨✨

## Installation

1. **Navigate to the web directory:**
   ```bash
   cd web
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start the development server:**
   ```bash
   npm run dev
   ```

4. **Open your browser:**
   Navigate to [http://localhost:3001](http://localhost:3001)

## Features

### 🎨 Arcade-Inspired Design
- Vibrant pink, red, and purple color palette
- Smooth animations with Framer Motion
- Glass morphism effects
- Delightful hover interactions

### 📊 Dashboard View
- **Stats Cards**: Quick overview of tasks, meetings, and priorities
- **Task List**: Beautiful cards showing your daily tasks with priorities
- **Calendar**: Timeline view of your meetings
- **Quick Actions**: One-click sync and planning

### 🎭 Design System

**Color Palette:**
- **Primary Pink**: `#ff2aad` - Main brand color
- **Accent Red**: `#ff3838` - High priority items
- **Soft Purple**: `#a855f7` - Secondary actions

**Custom Utilities:**
- `.glass` - Glass morphism effect
- `.glass-pink` - Pink tinted glass
- `.glass-purple` - Purple tinted glass
- `.text-gradient` - Arcade gradient text
- `.hover-lift` - Lift on hover animation

## Project Structure

```
web/
├── app/
│   ├── globals.css       # Global styles + utilities
│   ├── layout.tsx        # Root layout
│   └── page.tsx          # Dashboard page
├── components/
│   ├── Header.tsx        # Animated header
│   ├── TaskCard.tsx      # Task card component
│   ├── CalendarView.tsx  # Calendar events
│   └── QuickActions.tsx  # Action buttons
├── lib/
│   └── cn.ts            # Utility function
└── tailwind.config.ts   # Arcade colors + animations
```

## Customization

### Adding New Colors

Edit `tailwind.config.ts`:

```typescript
colors: {
  arcade: {
    // Add your custom colors here
    blue: {
      500: '#your-color',
    }
  }
}
```

### Creating Animations

Use Framer Motion for smooth animations:

```tsx
import { motion } from 'framer-motion'

<motion.div
  initial={{ opacity: 0 }}
  animate={{ opacity: 1 }}
  whileHover={{ scale: 1.05 }}
>
  Your content
</motion.div>
```

## Next Steps

1. **Connect to Agent API**: Wire up the Quick Actions to your Mastra agent
2. **Real-time Updates**: Add SSE/WebSocket for live sync progress
3. **Org File Integration**: Add file watcher and parser
4. **More Views**: Add dedicated pages for GitHub, Linear, Calendar

## Tips for Delightful UX

- ✨ Use micro-interactions for feedback
- 🎨 Keep the vibrant color palette consistent
- 🎭 Add playful copy and empty states
- 🚀 Ensure smooth transitions between states
- 💝 Make errors friendly and helpful

Enjoy building! 🎉
