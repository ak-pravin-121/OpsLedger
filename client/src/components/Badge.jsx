export default function Badge({ kind, value }) {
  return <span className={`badge ${kind}-${String(value).toLowerCase()}`}>{value}</span>;
}
