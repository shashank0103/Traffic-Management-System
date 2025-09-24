# Smart Traffic Management System - Frontend

A React-based dashboard for AI-optimized traffic signal management system built for SIH (Smart India Hackathon).

## Features

### 🚦 AI-Optimized Signal Timings
- Display current signal cycles vs AI-optimized cycles
- Real-time optimization recommendations
- Performance comparison metrics

### 🚨 Bottleneck & Congestion Alerts
- Highlight intersections predicted to be congested in the next 5–10 minutes
- Show severity levels (minor, major, critical) with icons
- Real-time traffic pattern analysis

### 📊 Performance Metrics
- Widget showing average commute time reduction percentage
- Small chart/heatmap showing busiest vs calm streets
- Trend graph of congestion during the day

### 🔄 Simulation vs Real Data
- Side-by-side view with two mini maps: one for traditional fixed signals and one for AI-optimized signals
- Visual comparison of traffic flow patterns
- Performance improvement statistics

### 🎮 Control Options
- Manual override button to simulate authority intervention
- Emergency lane priority toggle for ambulances/firetrucks
- System status monitoring

### 📹 Video Feeds (Demo Input)
- 4 traffic junction video feeds in popup cards (2x2 grid)
- Click-to-view live traffic feeds
- Placeholder videos ready for real traffic camera integration

## Project Structure

```
src/
├── components/           # Reusable UI components
│   ├── JunctionCard.jsx  # Each junction video + stats
│   ├── MetricsPanel.jsx  # Commute reduction, charts
│   ├── AlertsPanel.jsx   # Congestion alerts
│   ├── ControlPanel.jsx  # Manual override + emergency buttons
│   ├── ComparisonPanel.jsx # Simulation vs AI comparison section
│   └── Header.jsx        # Title, branding, status
├── pages/
│   └── Dashboard.jsx     # Main dashboard with layout
├── assets/               # Store video files here (for demo)
│   ├── junction1.mp4
│   ├── junction2.mp4
│   ├── junction3.mp4
│   └── junction4.mp4
├── App.jsx
└── main.jsx
```

## Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Backend setup (FastAPI):**
   ```bash
   python -m venv .venv
   .venv\\Scripts\\activate
   pip install -r backend/requirements.txt
   uvicorn backend.app:app --host 0.0.0.0 --port 8000 --reload
   ```
   - Ensure `VITE_API_URL` points to the backend (default `http://localhost:8000`).

3. **Replace video files:**
   - Replace the placeholder files in `src/assets/` with your actual traffic junction videos
   - Files should be named: `junction1.mp4`, `junction2.mp4`, `junction3.mp4`, `junction4.mp4`

4. **Run the development server:**
   ```bash
   npm run dev
   ```

5. **Open your browser:**
   - Navigate to `http://localhost:5173` (or the URL shown in terminal)

## Analyze a video from the dashboard
- In "Video Analysis (Backend)" section, choose a video file and click "Analyze".
- The result shows total vehicles, breakdown, and a snapshot image from the backend.

## Demo Features

- **Real-time Updates:** Data updates every 5 seconds to simulate live traffic monitoring
- **Interactive Controls:** Manual override and emergency mode toggles
- **Responsive Design:** Works on desktop and mobile devices
- **Mock Data:** Comprehensive dummy data for all traffic metrics and alerts

## Technology Stack

- **React 19** - Frontend framework
- **Vite** - Build tool and development server
- **CSS3** - Styling with modern CSS features (Grid, Flexbox, Animations)
- **HTML5 Video** - Video playback for traffic feeds

## Customization

### Adding Real Backend Integration
1. Replace the dummy data in `Dashboard.jsx` with API calls
2. Update the `setInterval` logic to fetch real-time data
3. Modify the data structure to match your backend API

### Styling Customization
- All components have their own CSS files for easy customization
- Color scheme can be modified in the CSS variables
- Responsive breakpoints can be adjusted in the CSS media queries

## Demo Data

The application includes comprehensive mock data for:
- 4 traffic junctions with varying congestion levels
- Real-time metrics (commute reduction, throughput, queue lengths)
- Dynamic alerts with different severity levels
- Performance comparison between traditional and AI-optimized signals
- System status indicators

## Future Enhancements

- Integration with real traffic cameras
- Machine learning model integration
- Real-time data from traffic sensors
- Mobile app version
- Advanced analytics and reporting
- Multi-city support

## License

This project is developed for SIH (Smart India Hackathon) demonstration purposes.