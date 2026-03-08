import { useState, useEffect } from "react";

interface OdenehoIconProps {
  src: string;
  alt?: string;
  className?: string;
  size?: "sm" | "md" | "lg";
}

const sizes = {
  sm: "w-8 h-8",
  md: "w-20 h-20",
  lg: "w-24 h-24",
};

export function OdenehoIcon({
  src,
  alt = "Odeneho",
  className = "",
  size = "sm",
}: OdenehoIconProps) {
  const [blinking, setBlinking] = useState(false);

  useEffect(() => {
    const scheduleNext = () => {
      const delay = 2500 + Math.random() * 3000; // blink every 2.5–5.5s
      return setTimeout(() => {
        setBlinking(true);
        setTimeout(() => setBlinking(false), 180);
        timerId = scheduleNext();
      }, delay);
    };

    let timerId = scheduleNext();
    return () => clearTimeout(timerId);
  }, []);

  return (
    <div className={`relative inline-flex ${sizes[size]} ${className}`}>
      <img
        src={src}
        alt={alt}
        className={`${sizes[size]} rounded-full object-cover`}
      />
      {/* Blink overlay — simulates a quick eye-close */}
      <div
        className={`
          absolute inset-0 rounded-full pointer-events-none
          transition-opacity duration-[80ms]
          ${blinking ? "opacity-100" : "opacity-0"}
        `}
        style={{
          background:
            "radial-gradient(ellipse 60% 18% at 50% 42%, hsl(var(--background)) 0%, transparent 100%)",
        }}
      />
      {/* Subtle glow ring */}
      <div className="absolute inset-0 rounded-full ring-2 ring-primary/20 animate-[pulse_4s_ease-in-out_infinite]" />
    </div>
  );
}
