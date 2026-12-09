"use client";

import { useEffect, useState } from "react";

// Today's date as "YYYY-MM-DD" in the student's own time zone. null on the server.
export function useToday() {
  const [today, setToday] = useState<string | null>(null);
  useEffect(() => {
    const d = new Date();
    const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the date is only known in the browser
    setToday(local);
  }, []);
  return today;
}
