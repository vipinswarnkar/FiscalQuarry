import { lazy, Suspense, useEffect } from "react";
import LandingPage from "./pages/LandingPage";
import AuthPage from "./pages/AuthPage";
import { useHashRoute } from "./hooks/useHashRoute";
import { getToken } from "./services/api";
import { LogoMark } from "./components/brand/Logo";
import { DEMO_MODE } from "./config/mode";

// Live workspace and demo workspace are separate chunks so the landing page stays light.
const WorkspacePage = lazy(() => import("./pages/WorkspacePage"));
const DemoWorkspacePage = lazy(() => import("./demo/DemoWorkspacePage"));

const LIVE_ONLY = ["/app", "/signin", "/signup"];

function Loading() {
  return (
    <div className="h-full flex items-center justify-center bg-bg">
      <LogoMark size={40} />
    </div>
  );
}

export default function App() {
  const [route, navigate] = useHashRoute();
  // In Demo Mode the token is never read, so no auth check or API call can start.
  const authed = !DEMO_MODE && !!getToken();

  useEffect(() => {
    if (DEMO_MODE && LIVE_ONLY.includes(route)) navigate("/demo");
    else if (route === "/app" && !authed) navigate("/signin");
  }, [route, authed, navigate]);

  const launch = () => navigate(DEMO_MODE ? "/demo" : getToken() ? "/app" : "/signin");
  const openDemo = () => navigate("/demo");

  if (route === "/demo") {
    return (
      <Suspense fallback={<Loading />}>
        <DemoWorkspacePage onExit={() => navigate("/")} />
      </Suspense>
    );
  }

  if (!DEMO_MODE && (route === "/signin" || route === "/signup")) {
    return (
      <AuthPage
        mode={route === "/signup" ? "signup" : "signin"}
        onModeChange={(m) => navigate(m === "signup" ? "/signup" : "/signin")}
        onAuthed={() => navigate("/app")}
        onBack={() => navigate("/")}
      />
    );
  }

  if (!DEMO_MODE && route === "/app" && authed) {
    return (
      <Suspense fallback={<Loading />}>
        <WorkspacePage onLogout={() => navigate("/")} />
      </Suspense>
    );
  }

  return <LandingPage onSignIn={() => navigate(DEMO_MODE ? "/demo" : "/signin")} onLaunch={launch} onDemo={openDemo} />;
}
