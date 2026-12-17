import { lazy, Suspense, useEffect } from "react";
import LandingPage from "./pages/LandingPage";
import AuthPage from "./pages/AuthPage";
import { useHashRoute } from "./hooks/useHashRoute";
import { getToken } from "./services/api";
import { LogoMark } from "./components/brand/Logo";

// The authenticated workspace is a separate chunk so the landing page stays light, and vice versa.
const WorkspacePage = lazy(() => import("./pages/WorkspacePage"));

export default function App() {
  const [route, navigate] = useHashRoute();
  const authed = !!getToken();

  // Guard the workspace route: without a stored token, go to sign-in.
  useEffect(() => {
    if (route === "/app" && !authed) navigate("/signin");
  }, [route, authed, navigate]);

  const launch = () => navigate(getToken() ? "/app" : "/signin");

  if (route === "/signin" || route === "/signup") {
    return (
      <AuthPage
        mode={route === "/signup" ? "signup" : "signin"}
        onModeChange={(m) => navigate(m === "signup" ? "/signup" : "/signin")}
        onAuthed={() => navigate("/app")}
        onBack={() => navigate("/")}
      />
    );
  }

  if (route === "/app" && authed) {
    return (
      <Suspense
        fallback={
          <div className="h-full flex items-center justify-center bg-bg">
            <LogoMark size={40} />
          </div>
        }
      >
        <WorkspacePage onLogout={() => navigate("/")} />
      </Suspense>
    );
  }

  return <LandingPage onSignIn={() => navigate("/signin")} onLaunch={launch} />;
}
