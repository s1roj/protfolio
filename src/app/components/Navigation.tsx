import { Link, useLocation } from "react-router-dom";
import { Code2 } from "lucide-react";

export function Navigation() {
  const location = useLocation();

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-b border-border">
      <div className="container mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
            <Code2 className="w-6 h-6 text-primary" />
            <span className="text-xl font-semibold">DevPortfolio</span>
          </Link>

          <div className="flex gap-8">
            <Link
              to="/"
              className={`relative py-2 transition-colors ${
                location.pathname === "/" ? "text-primary" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Home
              {location.pathname === "/" && (
                <span className="absolute bottom-0 left-0 w-full h-0.5 bg-primary"></span>
              )}
            </Link>
            <Link
              to="/projects"
              className={`relative py-2 transition-colors ${
                location.pathname === "/projects" ? "text-primary" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Projects
              {location.pathname === "/projects" && (
                <span className="absolute bottom-0 left-0 w-full h-0.5 bg-primary"></span>
              )}
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
}
