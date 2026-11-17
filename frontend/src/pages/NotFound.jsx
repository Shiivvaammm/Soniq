import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="space-y-3">
      <h2 className="font-display text-2xl">Page not found</h2>
      <Link to="/" className="text-neon hover:underline">Back to Home</Link>
    </div>
  );
}