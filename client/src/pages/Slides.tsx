import { useState, useEffect, useCallback } from "react";

/**
 * Class 3 Pre-Read Slides — V6
 * 
 * All slides are generated infographic images in minimalist cute style.
 * No screenshot slides with caption overlays — everything is baked into the images.
 * 100% static, PDF-friendly, no animations.
 */

const slides = [
  { src: "/manus-storage/v6-slide01-title_5137226a.png", title: "Class 3: The Game Changer" },
  { src: "/manus-storage/v6-slide02-recap_6155591d.png", title: "Last Time: Context Engineering" },
  { src: "/manus-storage/v6-slide03-bigidea_79c7d167.png", title: "Today's Big Idea" },
  { src: "/manus-storage/v6-slide04-statemachine_115a74c5.png", title: "State Machine = Modes + Switches" },
  { src: "/manus-storage/v6-slide05-arena_a81aecd0.png", title: "Battle Arena" },
  { src: "/manus-storage/v6-slide06-attacks_00e30120.png", title: "Your Fighter's Moves" },
  { src: "/manus-storage/v6-slide07-movement_de82fd87.png", title: "Movement Rules" },
  { src: "/manus-storage/v6-slide08-triangle_9ba752c1.png", title: "The Combat Triangle" },
  { src: "/manus-storage/v6-slide09-rushdown_10832598.png", title: "Example: Rushdown Rex" },
  { src: "/manus-storage/v6-slide10-zoner_4a261558.png", title: "Example: Zone Master" },
  { src: "/manus-storage/v6-slide11-tournament_44d3c468.png", title: "Tournament: World Cup Style" },
  { src: "/manus-storage/v6-slide12-mission_f4260520.png", title: "Build Your Champion!" },
];

export default function Slides() {
  const [current, setCurrent] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const goNext = useCallback(() => {
    setCurrent((c) => Math.min(c + 1, slides.length - 1));
  }, []);

  const goPrev = useCallback(() => {
    setCurrent((c) => Math.max(c - 1, 0));
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  }, []);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); goNext(); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); goPrev(); }
      else if (e.key === "f" || e.key === "F") { toggleFullscreen(); }
      else if (e.key === "Escape") { setIsFullscreen(false); }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [goNext, goPrev, toggleFullscreen]);

  useEffect(() => {
    const handleFsChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", handleFsChange);
    return () => document.removeEventListener("fullscreenchange", handleFsChange);
  }, []);

  const slide = slides[current];

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Header */}
      {!isFullscreen && (
        <header className="flex items-center justify-between px-4 md:px-6 py-3 bg-gray-50 border-b border-gray-200">
          <div className="flex items-center gap-3 min-w-0">
            <a href="/" className="text-gray-500 hover:text-gray-900 text-sm shrink-0">← Back</a>
            <span className="text-gray-300 hidden md:inline">|</span>
            <h1 className="text-gray-900 font-semibold text-sm md:text-lg truncate">{slide.title}</h1>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="text-gray-500 text-sm font-mono">{current + 1} / {slides.length}</span>
            <button onClick={toggleFullscreen} className="hidden md:block px-3 py-1.5 bg-gray-200 hover:bg-gray-300 text-gray-700 text-sm rounded-md">
              Fullscreen
            </button>
          </div>
        </header>
      )}

      {/* Main slide area */}
      <div className="flex-1 flex items-center justify-center relative select-none overflow-hidden bg-white cursor-pointer" onClick={goNext}>
        {/* Nav arrows */}
        <button onClick={(e) => { e.stopPropagation(); goPrev(); }} disabled={current === 0}
          className="absolute left-2 md:left-4 z-20 w-10 h-10 md:w-12 md:h-12 flex items-center justify-center rounded-full bg-gray-900/30 hover:bg-gray-900/50 text-white disabled:opacity-20">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="15 18 9 12 15 6" /></svg>
        </button>
        <button onClick={(e) => { e.stopPropagation(); goNext(); }} disabled={current === slides.length - 1}
          className="absolute right-2 md:right-4 z-20 w-10 h-10 md:w-12 md:h-12 flex items-center justify-center rounded-full bg-gray-900/30 hover:bg-gray-900/50 text-white disabled:opacity-20">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="9 18 15 12 9 6" /></svg>
        </button>

        {/* Slide image */}
        <div className="px-4 md:px-12 py-4">
          <img
            src={slide.src}
            alt={slide.title}
            className="max-w-full max-h-[calc(100vh-100px)] object-contain"
            style={{ maxHeight: isFullscreen ? "95vh" : undefined }}
            draggable={false}
          />
        </div>
      </div>

      {/* Bottom progress dots */}
      {!isFullscreen && (
        <div className="flex items-center justify-center gap-1.5 py-3 bg-gray-50 border-t border-gray-200 px-4">
          {slides.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrent(i)}
              className={`h-2 rounded-full transition-all ${i === current ? "bg-[#2EC4B6] w-6" : "w-2 bg-gray-300 hover:bg-gray-400"}`}
              title={slides[i].title}
            />
          ))}
        </div>
      )}

      {/* Fullscreen minimal nav */}
      {isFullscreen && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-3 bg-black/70 backdrop-blur px-4 py-2 rounded-full opacity-0 hover:opacity-100">
          <span className="text-white/70 text-sm font-mono">{current + 1}/{slides.length}</span>
          <button onClick={toggleFullscreen} className="text-white/70 hover:text-white text-sm">Exit</button>
        </div>
      )}
    </div>
  );
}
