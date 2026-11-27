"use client";

import { useCallback, useState } from "react";

export type GeolocationErrorReason = "unsupported" | "permission-denied" | "position-unavailable";

export function useGeolocation() {
  const [error, setError] = useState<GeolocationErrorReason | null>(null);
  // A position fix can take several seconds; without this the button looks dead.
  const [locating, setLocating] = useState(false);

  const requestLocation = useCallback((onSuccess: (origin: { lat: number; lon: number }) => void) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setError("unsupported");
      return;
    }

    setError(null);
    setLocating(true);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        onSuccess({ lat: position.coords.latitude, lon: position.coords.longitude });
      },
      (positionError) => {
        setLocating(false);
        setError(
          positionError.code === positionError.PERMISSION_DENIED
            ? "permission-denied"
            : "position-unavailable",
        );
      },
    );
  }, []);

  return { error, locating, requestLocation };
}
