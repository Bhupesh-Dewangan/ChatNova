function UnreadBadge({ count }) {
  if (!count || count <= 0) return null;

  const label = count > 99 ? "99+" : count;

  return (
    <span className="min-w-5 h-5 px-1.5 flex items-center justify-center rounded-full bg-cyan-500 text-slate-900 text-xs font-semibold">
      {label}
    </span>
  );
}

export default UnreadBadge;
