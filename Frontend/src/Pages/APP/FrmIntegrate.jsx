import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";
import { Loader2, AlertCircle } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

const BASE_URL = import.meta.env.VITE_BASE_URL;
const inFlightIntegrateRequests = new Map();

const getQueryParam = (searchParams, ...keys) => {
  for (const key of keys) {
    const val = searchParams.get(key);
    if (val !== null && val !== "") return val;
  }
  for (const [paramKey, paramVal] of searchParams.entries()) {
    if (keys.some((k) => k.toLowerCase() === paramKey.toLowerCase()) && paramVal !== "") {
      return paramVal;
    }
  }
  return "";
};

const FrmIntegrate = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { login } = useAuth();
  const loginRef = useRef(login);
  loginRef.current = login;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const str = getQueryParam(searchParams, "str");
  const ns = getQueryParam(searchParams, "ns");
  const ulbId = getQueryParam(searchParams, "ULBID", "ulbId", "ulbid");
  const ulbDistrict = getQueryParam(searchParams, "ULBDistrict", "ulbDistrict", "ulbdistrict");
  const reqtype = getQueryParam(searchParams, "reqtype");
  const appid = getQueryParam(searchParams, "appid");

  useEffect(() => {
    let ignore = false;

    const runIntegration = async () => {
      if (!str) {
        setError("Missing required 'str' parameter in URL.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");

      try {
        const requestKey = JSON.stringify({
          str,
          ns,
          ULBID: ulbId,
          ULBDistrict: ulbDistrict,
          reqtype,
          appid,
        });

        let pendingRequest = inFlightIntegrateRequests.get(requestKey);
        if (!pendingRequest) {
          pendingRequest = axios
            .post(`${BASE_URL}/api/app/integrate`, {
              str,
              ns,
              ULBID: ulbId,
              ULBDistrict: ulbDistrict,
              reqtype,
              appid,
            })
            .finally(() => {
              inFlightIntegrateRequests.delete(requestKey);
            });
          inFlightIntegrateRequests.set(requestKey, pendingRequest);
        }

        const response = await pendingRequest;

        if (ignore) return;

        const result = response.data;
        const data = result?.data;

        if (!result?.ok || !data) {
          throw new Error(result?.error || result?.message || "Integration failed.");
        }

        if (data.isExternalRedirect && data.redirectUrl) {
          window.location.replace(data.redirectUrl);
          return;
        }

        if (data.token && data.refreshToken && data.user) {
          loginRef.current(data.user, data.token, data.refreshToken);
        }

        sessionStorage.setItem("integrateResult", JSON.stringify(data));

        if (!data.nextRoute) {
          throw new Error("Target route was not returned by integration service.");
        }

        navigate(data.nextRoute, {
          state: data.navigationState || {},
          replace: true,
        });
      } catch (err) {
        if (ignore) return;
        const message =
          err?.response?.data?.error ||
          err?.response?.data?.message ||
          err?.message ||
          "Unable to complete application integration.";
        setError(message);
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    runIntegration();

    return () => {
      ignore = true;
    };
  }, [str, ns, ulbId, ulbDistrict, reqtype, appid, navigate]);

  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-slate-50 px-4 py-8">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-lg font-semibold text-[#0E6E8C]">Application Integration</h1>

        {loading && (
          <div className="mt-4 flex items-center gap-3 text-sm text-slate-600">
            <Loader2 className="h-5 w-5 animate-spin text-[#0E6E8C]" />
            <span>Verifying integration and redirecting...</span>
          </div>
        )}

        {!loading && error && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>
    </main>
  );
};

export default FrmIntegrate;
