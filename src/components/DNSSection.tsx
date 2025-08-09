import { h } from 'preact';

interface DNSSectionProps {
  dnsData: string;
}

export function DNSSection({ dnsData }: DNSSectionProps) {
  return (
    <div class="dns-section">
      <div class="dns-title">DNS Resolution</div>
      <div class="dns-content">{dnsData}</div>
    </div>
  );
} 