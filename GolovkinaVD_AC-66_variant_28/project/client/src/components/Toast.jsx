export function Toast({ message, type = 'success' }) {
  if (!message) return null;
  return <div role="status" className={`toast ${type}`}>{message}</div>;
}
