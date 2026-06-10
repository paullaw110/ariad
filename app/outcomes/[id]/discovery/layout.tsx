// The DiscoveryStateProvider is now mounted on the outcome layout so that
// downstream phases (orchestrate, automate, etc.) can read in-session
// confirmations to drive the live approval card. This file is kept to make the
// nested route structure explicit.
export default function DiscoveryLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
