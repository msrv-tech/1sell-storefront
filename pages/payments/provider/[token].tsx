import { useRouter } from "next/router";
import { useEffect, useState } from "react";

export default function ProviderPayPage() {
  const router = useRouter();
  const { token } = router.query as { token?: string };
  const [confirming, setConfirming] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    if (!token) return;
    setConfirming(true);
    setStatus(null);
    setMessage(null);
    setError(null);
    try {
      const res = await fetch('/api/payments/provider/confirm', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token }) });
      const text = await res.text();
      let json: any = null;
      if (text) {
        try { json = JSON.parse(text); } catch { json = null; }
      }
      const detectedStatus: string | null = typeof json?.status === 'string' ? json.status : (res.status === 202 ? 'requires_action' : null);
      if (detectedStatus) setStatus(detectedStatus);
      if (!res.ok && res.status !== 202) {
        const msg = json?.error_message || json?.message || text || 'Не удалось подтвердить оплату';
        throw new Error(msg);
      }
      if (detectedStatus === 'failed' || detectedStatus === 'canceled' || detectedStatus === 'cancelled' || detectedStatus === 'declined') {
        const msg = json?.error_message || json?.message || 'Оплата отклонена провайдером';
        throw new Error(msg);
      }
      if (detectedStatus === 'requires_action') {
        const redirectUrl = json?.next_action?.redirect_url || json?.redirect_url;
        if (redirectUrl) {
          setMessage('Переходим на страницу дополнительного подтверждения...');
          await router.replace(String(redirectUrl));
        } else {
          setMessage('Провайдер ожидает дополнительное действие. После завершения вернитесь на эту страницу.');
        }
        return;
      }
      if (detectedStatus === 'processing' || detectedStatus === 'pending') {
        setMessage('Платёж обрабатывается у провайдера. Статус обновится автоматически.');
        return;
      }
      if (json?.return_url) {
        await router.replace(String(json.return_url));
        return;
      }
      const ret = router.query.return_url ? String(router.query.return_url) : '/checkout';
      await router.replace(ret + (ret.includes('?') ? '&' : '?') + 'paid=1');
    } catch (err: any) {
      setError(String(err?.message || err));
    } finally {
      setConfirming(false);
    }
  }

  useEffect(() => {
    // auto confirm after mount
    if (token) void confirm();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: 16 }}>
      <h1>Оплата у провайдера</h1>
      <p>Токен: {token}</p>
      {status && <p style={{ color: '#2563eb' }}>Текущий статус: {status}</p>}
      {message && <p style={{ color: '#555' }}>{message}</p>}
      {error && <p style={{ color: '#b00' }}>Ошибка: {error}</p>}
      <button onClick={confirm} disabled={confirming}>{confirming ? 'Подтверждаем...' : 'Подтвердить'}</button>
    </div>
  );
}


