# CHROMASCAPE — Expressive Wallpaper Studio

An expressive Mobile (`9:16`) & Desktop (`16:9` / `21:9`) wallpaper web app powered by the **Pexels API v1**, complete with an interactive **Device Studio Preview** (Phone Lockscreen, Phone Homescreen, Desktop Monitor, and Raw Canvas).

## Features

- **Mobile & Desktop Modes**: Switch seamlessly between `All Screens`, `Mobile 9:16` (`orientation=portrait`), and `Desktop 16:9` (`orientation=landscape`).
- **Expressive Adaptive UI**: Ambient aurora backdrop shifts dynamically to match the dominant color (`avg_color`) of the wallpaper you hover or inspect.
- **Interactive Device Studio Modal**:
  - Preview any wallpaper inside a live **Phone Lockscreen** (Dynamic Island, real-time clock, glass notification), **Phone Homescreen**, **Desktop Monitor**, or **Raw Canvas**.
  - Adjust **Lockscreen Dim**, **Glass Blur**, and **Monochrome Noir** non-destructively in real time.
  - Export **Mobile Pro (`1290×2796`)**, **Desktop 4K (`3840×2160`)**, **Ultrawide (`3440×1440`)**, **Original Raw**, or **Custom Studio PNG** with your tweaks baked in.
- **Category & Dominant Hue Filters**: Filter by curated categories and Pexels color swatches.
- **Saved Collection Drawer**: Bookmark wallpapers locally (`localStorage`) with Mobile/Desktop filtering.
- **Instant Demo Showcase + Live Pexels API**: Works immediately out of the box with 26 curated Pexels photos, and connects to unlimited live Pexels search when you add your free API key.

## Running Locally

Start the zero-dependency Python 3 server:

```powershell
python server.py
```

Then open [http://127.0.0.1:8765](http://127.0.0.1:8765) in your browser.

### Connecting Your Pexels API Key

Get a free API key at [pexels.com/api](https://www.pexels.com/api/), then choose either option:

1. **In the UI (recommended)**: Click the **Demo Showcase** button in the top-right header and paste your key into the modal.
2. **Via `.env`**: Copy `.env.example` to `.env`, set `PEXELS_API_KEY=your_key_here`, and restart `server.py`.
