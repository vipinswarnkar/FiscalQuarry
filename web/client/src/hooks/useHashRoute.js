import { useCallback, useEffect, useState } from "react";

// Minimal hash router: #/ (landing), #/signin, #/signup, #/app. Landing-page
// section anchors (#overview etc.) are treated as the landing route.
const parse = () => {
  const h = window.location.hash.replace(/^#/, "");
  if (h.startsWith("/")) return h.split("?")[0] || "/";
  return "/";
};

export function useHashRoute() {
  const [route, setRoute] = useState(parse);
  useEffect(() => {
    const on = () => setRoute(parse());
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  const navigate = useCallback((to) => {
    if (window.location.hash !== `#${to}`) window.location.hash = to;
    window.scrollTo(0, 0);
  }, []);
  return [route, navigate];
}
