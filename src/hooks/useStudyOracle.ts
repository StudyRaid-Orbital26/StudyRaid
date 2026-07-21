import { useCallback, useEffect, useRef, useState } from "react";

import {
  generateStudyOracleReport,
  loadCachedStudyOracleReport
} from "../services/studyOracleService";
import type { StudyOracleReport } from "../types/studyOracle";

export function useStudyOracle(userId: string | null | undefined) {
  const [report, setReport] = useState<StudyOracleReport | null>(null);
  const [reportOwnerId, setReportOwnerId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const activeUserIdRef = useRef(userId);
  const reportRef = useRef<StudyOracleReport | null>(null);
  const inFlightRef = useRef<{ userId: string; promise: Promise<void> } | null>(null);

  useEffect(() => {
    activeUserIdRef.current = userId;
  }, [userId]);

  useEffect(() => {
    reportRef.current = report;
  }, [report]);

  const refresh = useCallback(async () => {
    if (!userId) return;
    if (inFlightRef.current?.userId === userId) return inFlightRef.current.promise;

    const request = (async () => {
      setLoading((current) => current || reportRef.current === null);
      try {
        const generated = await generateStudyOracleReport();
        if (activeUserIdRef.current !== userId) return;

        if (generated.report) {
          setReport(generated.report);
          setReportOwnerId(userId);
          reportRef.current = generated.report;
          setErrorMessage("");
        } else if (!reportRef.current) {
          setErrorMessage(generated.errorMessage ?? "The Study Oracle is temporarily unavailable.");
        }
      } catch {
        if (activeUserIdRef.current === userId && !reportRef.current) {
          setErrorMessage("The Study Oracle could not connect right now.");
        }
      } finally {
        if (activeUserIdRef.current === userId) setLoading(false);
      }
    })();

    inFlightRef.current = { userId, promise: request };
    try {
      await request;
    } finally {
      if (inFlightRef.current?.promise === request) inFlightRef.current = null;
    }
  }, [userId]);

  useEffect(() => {
    if (!userId) {
      setReport(null);
      setReportOwnerId(null);
      reportRef.current = null;
      setErrorMessage("");
      setLoading(false);
      return;
    }

    let cancelled = false;
    setReport(null);
    setReportOwnerId(null);
    reportRef.current = null;
    setLoading(true);
    void (async () => {
      try {
        const cached = await loadCachedStudyOracleReport(userId);
        if (cancelled || activeUserIdRef.current !== userId) return;
        if (cached.report) {
          setReport(cached.report);
          setReportOwnerId(userId);
          reportRef.current = cached.report;
          setErrorMessage("");
        }
      } catch {
        if (!cancelled && activeUserIdRef.current === userId && !reportRef.current) {
          setErrorMessage("The Study Oracle could not connect right now.");
        }
      } finally {
        if (!cancelled && activeUserIdRef.current === userId) void refresh();
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [refresh, userId]);

  return {
    report: reportOwnerId === userId ? report : null,
    loading,
    errorMessage,
    refresh
  };
}
