interface Props {
  label: string;
  value: string;
  color?: "blue" | "red" | "default";
}

export default function StatCard({ label, value, color = "default" }: Props) {
  const colors = {
    blue: "text-blue-600",
    red: "text-red-500",
    default: "text-slate-700",
  };
  return (
    <div className="bg-white rounded-lg shadow-sm border border-slate-100 px-3 py-2 flex flex-col items-center min-w-[100px]">
      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{label}</span>
      <span className={`text-sm font-bold ${colors[color]}`}>{value}</span>
    </div>
  );
}
