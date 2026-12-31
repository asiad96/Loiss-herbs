export default function Loading({ label = "Loading…" }) {
  return (
    <div className="flex items-center justify-center py-16 text-sage-500">
      <div className="h-6 w-6 border-2 border-sage-300 border-t-sage-600 rounded-full animate-spin mr-3" />
      <span className="text-sm">{label}</span>
    </div>
  );
}
