import React, { useCallback, useEffect, useRef, useState } from "react";

interface GyroTiltImageProps {
  src?: string;
  alt: string;
  fallbackTitle?: string;
  className?: string;
  intensity?: number;
  loading?: "lazy" | "eager";
}

interface DeviceOrientationEventWithPermission {
  requestPermission?: () => Promise<"granted" | "denied">;
}

export const GyroTiltImage: React.FC<GyroTiltImageProps> = ({
  src,
  alt,
  fallbackTitle = "MOVLO",
  className = "",
  intensity = 10,
  loading = "lazy"
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [imgError, setImgError] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, tx: 0, ty: 0, glowX: 50, glowY: 50 });
  const [isActive, setIsActive] = useState(false);
  const baselineRef = useRef<{ beta: number; gamma: number } | null>(null);
  const pointerActiveRef = useRef(false);
  const reducedMotionRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotionRef.current = mq.matches;

    const onOrientation = (e: DeviceOrientationEvent) => {
      if (reducedMotionRef.current || pointerActiveRef.current) return;
      if (e.beta == null || e.gamma == null) return;

      if (!baselineRef.current) {
        baselineRef.current = { beta: e.beta, gamma: e.gamma };
      }

      const dBeta = Math.max(-22, Math.min(22, e.beta - baselineRef.current.beta));
      const dGamma = Math.max(-22, Math.min(22, e.gamma - baselineRef.current.gamma));

      const normX = dGamma / 22; // -1 to 1 (left/right)
      const normY = dBeta / 22; // -1 to 1 (up/down)

      setTilt({
        rx: -normY * intensity * 0.75,
        ry: normX * intensity * 0.9,
        tx: -normX * intensity * 1.1,
        ty: -normY * intensity * 0.9,
        glowX: 50 + normX * 28,
        glowY: 50 + normY * 28
      });
    };

    window.addEventListener("deviceorientation", onOrientation, { passive: true });
    return () => window.removeEventListener("deviceorientation", onOrientation);
  }, [intensity]);

  const requestIosMotionOnce = useCallback(() => {
    if (typeof window === "undefined") return;
    const doe = window.DeviceOrientationEvent as unknown as
      | DeviceOrientationEventWithPermission
      | undefined;
    if (doe && typeof doe.requestPermission === "function") {
      doe.requestPermission().catch(() => {
        // User declined or unsupported; pointer tilt still works
      });
    }
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotionRef.current || !containerRef.current) return;
    pointerActiveRef.current = true;
    setIsActive(true);

    const rect = containerRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width; // 0..1
    const y = (e.clientY - rect.top) / rect.height; // 0..1
    const normX = (x - 0.5) * 2; // -1..1
    const normY = (y - 0.5) * 2; // -1..1

    setTilt({
      rx: -normY * intensity,
      ry: normX * intensity,
      tx: -normX * intensity * 1.25,
      ty: -normY * intensity * 1.25,
      glowX: x * 100,
      glowY: y * 100
    });
  };

  const handlePointerLeave = () => {
    pointerActiveRef.current = false;
    setIsActive(false);
    setTilt({ rx: 0, ry: 0, tx: 0, ty: 0, glowX: 50, glowY: 50 });
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={requestIosMotionOnce}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{
        perspective: "1000px",
        transformStyle: "preserve-3d"
      }}
      className={`relative overflow-hidden bg-neutral-100 border border-neutral-200 ${className}`}
    >
      <div
        style={{
          transform: `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) scale(1.06) translate3d(${tilt.tx.toFixed(2)}px, ${tilt.ty.toFixed(2)}px, 0)`,
          transition: isActive
            ? "transform 90ms cubic-bezier(0.16, 1, 0.3, 1)"
            : "transform 360ms cubic-bezier(0.16, 1, 0.3, 1)",
          willChange: "transform"
        }}
        className="w-full h-full"
      >
        {!imgError && src ? (
          <img
            src={src}
            alt={alt}
            loading={loading}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover select-none"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-neutral-100 px-4 text-center text-neutral-500 text-xs uppercase tracking-[0.16em]">
            {fallbackTitle}
          </div>
        )}
      </div>

      {/* Subtle gyroscope/pointer specular lighting sheen */}
      <div
        aria-hidden="true"
        style={{
          background: `radial-gradient(circle at ${tilt.glowX.toFixed(1)}% ${tilt.glowY.toFixed(1)}%, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0) 60%)`,
          opacity: isActive || tilt.rx !== 0 || tilt.ry !== 0 ? 1 : 0,
          transition: "opacity 240ms ease"
        }}
        className="pointer-events-none absolute inset-0"
      />
    </div>
  );
};
