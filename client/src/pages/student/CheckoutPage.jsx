import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Lock,
  ShoppingBag,
  Store,
  Wallet,
} from 'lucide-react';
import api, { resolveImageUrl } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { EmptyState, PageTransition, PrimaryButton } from '../../components/MotionPrimitives';
import { formatCurrency } from '../../utils/format';

const loadRazorpayScript = () =>
  new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const existing = document.querySelector(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

export const CheckoutPage = () => {
  const { user } = useAuth();
  const { items, summary, clearCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [paymentMethod, setPaymentMethod] = useState('pay_at_counter');
  const [copiedKey, setCopiedKey] = useState('');
  const [notes, setNotes] = useState('');
  const [config, setConfig] = useState({
    onlinePaymentEnabled: false,
    gateway: null,
    publicKey: null,
    canteenOpen: true,
    taxRate: 0,
  });
  const [loadingConfig, setLoadingConfig] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(() => searchParams.get('paymentError') || '');

  useEffect(() => {
    if (searchParams.get('paymentError')) {
      setPaymentMethod('online');
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    api
      .get('/orders/payment-config')
      .then((res) => {
        setConfig(res.data.data);
        if (res.data.data.onlinePaymentEnabled && res.data.data.gateway === 'razorpay') {
          loadRazorpayScript();
        }
      })
      .catch(() => {})
      .finally(() => setLoadingConfig(false));
  }, []);

  const taxAmount = Math.round(((summary.subtotal * (config.taxRate || 0)) / 100) * 100) / 100;
  const totalAmount = Math.round((summary.subtotal + taxAmount) * 100) / 100;

  const finalizeOrder = async (orderPayload) => {
    const res = await api.post('/orders', orderPayload);
    const createdOrder = res.data.data.order;

    clearCart();
    showToast({
      title: `Token ${createdOrder.pickupToken} confirmed`,
      message: `Order ${createdOrder.orderNumber} sent to the kitchen.`,
      type: 'success',
      duration: 5000,
    });

    navigate(`/student/track/${createdOrder._id}`, { replace: true });
  };

  const handleRazorpayCheckout = async (orderItemsPayload) => {
    const scriptLoaded = await loadRazorpayScript();
    if (!scriptLoaded || !window.Razorpay) {
      throw new Error('Could not load Razorpay Checkout. Check your internet connection.');
    }

    const intentRes = await api.post('/orders/payment-intent', {
      items: orderItemsPayload,
      notes: notes.trim(),
      returnOrigin: window.location.origin,
    });
    const { gatewayOrder } = intentRes.data.data;

    const cleanPhone = (user?.phone || '').replace(/\D/g, '').slice(-10);
    const callbackUrl = `${window.location.origin}/api/orders/razorpay-callback`;

    await new Promise((resolve, reject) => {
      const rzp = new window.Razorpay({
        key: config.publicKey,
        amount: gatewayOrder.amount,
        currency: gatewayOrder.currency || 'INR',
        name: 'Campus Canteen',
        description: `Order (${summary.totalItems} item${summary.totalItems === 1 ? '' : 's'})`,
        order_id: gatewayOrder.id,
        callback_url: callbackUrl,
        redirect: true,
        prefill: {
          name: user?.name || '',
          email: user?.email || '',
          ...(cleanPhone.length === 10 ? { contact: cleanPhone } : {}),
        },
        notes: {
          studentId: user?.studentId || '',
        },
        config: {
          display: {
            blocks: {
              upi_collect: {
                name: 'Pay with UPI ID / QR',
                instruments: [
                  {
                    method: 'upi',
                    flows: ['collect', 'qr'],
                  },
                ],
              },
            },
            sequence: ['block.upi_collect'],
            preferences: {
              show_default_blocks: true,
            },
          },
        },
        theme: {
          color: '#c84b18',
        },
        modal: {
          ondismiss: () => {
            reject(new Error('Payment was cancelled.'));
          },
        },
      });

      rzp.on('payment.failed', (resp) => {
        reject(new Error(resp?.error?.description || 'Payment failed. Please try again.'));
      });

      rzp.open();
    });
  };

  const handleConfirmOrder = async (e) => {
    e.preventDefault();
    setError('');

    if (items.length === 0) {
      setError('Your tray is empty.');
      return;
    }
    if (summary.hasUnavailable) {
      setError('Remove sold-out items before checking out.');
      return;
    }

    const orderItemsPayload = items.map((i) => ({ foodItem: i._id, quantity: i.quantity }));
    setSubmitting(true);

    try {
      if (paymentMethod === 'online') {
        if (!config.onlinePaymentEnabled) {
          throw new Error('Online payment is not configured.');
        }
        if (config.gateway === 'razorpay') {
          await handleRazorpayCheckout(orderItemsPayload);
        } else {
          throw new Error(`Unsupported active gateway: ${config.gateway}`);
        }
      } else {
        await finalizeOrder({
          items: orderItemsPayload,
          paymentMethod: 'pay_at_counter',
          notes: notes.trim(),
        });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <PageTransition>
        <EmptyState
          icon={ShoppingBag}
          title="Nothing to check out"
          description="Your tray is empty. Pick something from the menu first."
          action={
            <Link
              to="/student/menu"
              className="rounded-lg bg-[#C84B18] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#A93D12]"
            >
              Browse menu
            </Link>
          }
        />
      </PageTransition>
    );
  }

  return (
    <PageTransition className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#1C1917]">Checkout</h1>
        <p className="mt-1 text-sm text-[#78716C]">
          Confirm your details to send the order to the kitchen
        </p>
      </div>

      {!config.canteenOpen && (
        <div className="flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <AlertCircle className="h-5 w-5 shrink-0 text-rose-600" />
          <span>The canteen counter is currently closed for new orders.</span>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700">
          {error}
        </div>
      )}

      <form onSubmit={handleConfirmOrder} className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          {/* Student Details */}
          <div className="rounded-xl border border-[#E6DFD3] bg-[#FFFDF9] p-6">
            <h2 className="font-display text-base font-bold text-[#1C1917]">Pickup details</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-[#EFE8DC] bg-[#FAF7F2] p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#78716C]">
                  Name
                </p>
                <p className="mt-0.5 text-sm font-semibold text-[#1C1917]">{user?.name}</p>
              </div>
              <div className="rounded-lg border border-[#EFE8DC] bg-[#FAF7F2] p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#78716C]">
                  Student ID
                </p>
                <p className="mt-0.5 font-mono text-sm font-semibold text-[#1C1917]">
                  {user?.studentId || 'Student'}
                </p>
              </div>
              <div className="rounded-lg border border-[#EFE8DC] bg-[#FAF7F2] p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#78716C]">
                  Email
                </p>
                <p className="mt-0.5 text-sm text-[#44403C]">{user?.email}</p>
              </div>
              <div className="rounded-lg border border-[#EFE8DC] bg-[#FAF7F2] p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#78716C]">
                  Phone
                </p>
                <p className="mt-0.5 font-mono text-sm text-[#44403C]">
                  {user?.phone || 'Not set'}
                </p>
              </div>
            </div>

            <div className="mt-4">
              <label className="mb-1.5 block text-xs font-semibold text-[#292524]">
                Note for kitchen (optional)
              </label>
              <textarea
                rows={2}
                maxLength={300}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Less spicy, extra chutney..."
                className="w-full rounded-lg border border-[#DDD4C6] bg-white p-3 text-sm outline-none focus:border-[#C84B18] focus:ring-2 focus:ring-[#C84B18]/15"
              />
            </div>
          </div>

          {/* Payment Method */}
          <div className="rounded-xl border border-[#E6DFD3] bg-[#FFFDF9] p-6">
            <h2 className="font-display text-base font-bold text-[#1C1917]">Payment</h2>
            <p className="mt-1 text-xs text-[#78716C]">Choose how you want to pay</p>

            <div className="mt-4 space-y-3">
              <label
                className={`flex cursor-pointer items-start gap-3.5 rounded-xl border p-4 transition-colors ${
                  paymentMethod === 'pay_at_counter'
                    ? 'border-[#C84B18] bg-[#FDF6F2]'
                    : 'border-[#E6DFD3] hover:bg-[#FAF7F2]'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="pay_at_counter"
                  checked={paymentMethod === 'pay_at_counter'}
                  onChange={() => setPaymentMethod('pay_at_counter')}
                  className="mt-1 accent-[#C84B18]"
                />
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FCECE4] text-[#C84B18]">
                  <Store className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[#1C1917]">Pay at counter</span>
                    <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                      Cash / UPI
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#78716C]">
                    Pay at Counter 1 when you show your token.
                  </p>
                </div>
              </label>

              {!loadingConfig && config.onlinePaymentEnabled ? (
                <div className="space-y-2.5">
                  <label
                    className={`flex cursor-pointer items-start gap-3.5 rounded-xl border p-4 transition-colors ${
                      paymentMethod === 'online'
                        ? 'border-[#C84B18] bg-[#FDF6F2]'
                        : 'border-[#E6DFD3] hover:bg-[#FAF7F2]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="online"
                      checked={paymentMethod === 'online'}
                      onChange={() => setPaymentMethod('online')}
                      className="mt-1 accent-[#C84B18]"
                    />
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-700">
                      <CreditCard className="h-5 w-5" />
                    </div>
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-bold text-[#1C1917]">
                          Pay online (Razorpay)
                        </span>
                        <span className="rounded-md bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-800">
                          {config.publicKey?.startsWith('rzp_test_')
                            ? 'Test mode'
                            : 'UPI / Cards'}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#78716C]">
                        Pay with UPI, QR, or card before picking up.
                      </p>
                    </div>
                  </label>

                  {paymentMethod === 'online' && config.publicKey?.startsWith('rzp_test_') && (
                    <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3.5 text-xs text-sky-900">
                      <p className="font-bold">Test checkout credentials</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {[
                          { label: 'UPI', val: 'success@razorpay' },
                          { label: 'Card', val: '4111111111111111' },
                        ].map((chip) => (
                          <button
                            key={chip.label}
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(chip.val);
                              setCopiedKey(chip.val);
                              setTimeout(() => setCopiedKey(''), 1800);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-md border border-sky-200 bg-white px-2.5 py-1.5 font-mono text-[11px] font-semibold text-sky-800 hover:bg-sky-50"
                          >
                            <span>
                              {chip.label}: {chip.val}
                            </span>
                            {copiedKey === chip.val ? (
                              <Check className="h-3 w-3 text-emerald-700" />
                            ) : (
                              <Copy className="h-3 w-3 text-sky-600" />
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex items-start gap-3 rounded-xl border border-dashed border-[#DDD4C6] bg-[#FAF7F2] p-4 text-xs text-[#78716C]">
                  <Wallet className="mt-0.5 h-4 w-4 shrink-0 text-[#8A8178]" />
                  <div>
                    <p className="font-semibold text-[#44403C]">Online payment not enabled</p>
                    <p className="mt-0.5">
                      Add <code className="font-mono text-[#292524]">RAZORPAY_KEY_ID</code> and{' '}
                      <code className="font-mono text-[#292524]">RAZORPAY_KEY_SECRET</code> to{' '}
                      <code className="font-mono text-[#292524]">server/.env</code> to enable online
                      checkout.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Summary */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 rounded-xl border border-[#E6DFD3] bg-[#FFFDF9] p-6">
            <h2 className="font-display text-lg font-bold text-[#1C1917]">Order summary</h2>

            <div className="mt-4 max-h-72 space-y-3 overflow-y-auto pr-1">
              {items.map((item) => (
                <div key={item._id} className="flex items-center justify-between gap-3 text-sm">
                  <div className="flex min-w-0 items-center gap-3">
                    <img
                      src={resolveImageUrl(item.image)}
                      alt={item.name}
                      className="h-11 w-11 shrink-0 rounded-lg object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#1C1917]">{item.name}</p>
                      <p className="font-mono text-xs text-[#78716C] tabular-nums">
                        {item.quantity} × {formatCurrency(item.price)}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono font-semibold tabular-nums text-[#1C1917]">
                    {formatCurrency(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-5 space-y-2.5 border-t border-[#EFE8DC] pt-4 text-sm">
              <div className="flex justify-between text-[#57534E]">
                <span>Subtotal</span>
                <span className="font-mono font-medium tabular-nums text-[#1C1917]">
                  {formatCurrency(summary.subtotal)}
                </span>
              </div>
              {config.taxRate > 0 && (
                <div className="flex justify-between text-[#57534E]">
                  <span>Tax ({config.taxRate}%)</span>
                  <span className="font-mono font-medium tabular-nums text-[#1C1917]">
                    {formatCurrency(taxAmount)}
                  </span>
                </div>
              )}
              <div className="flex justify-between border-t border-[#EFE8DC] pt-3">
                <span className="font-semibold text-[#1C1917]">Total</span>
                <span className="font-mono text-xl font-bold tabular-nums text-[#C84B18]">
                  {formatCurrency(totalAmount)}
                </span>
              </div>
            </div>

            <PrimaryButton
              type="submit"
              disabled={submitting || !config.canteenOpen || summary.hasUnavailable}
              className="mt-6 w-full py-3.5"
            >
              <CheckCircle2 className="h-4.5 w-4.5" />
              {submitting
                ? paymentMethod === 'online'
                  ? 'Opening Razorpay...'
                  : 'Placing order...'
                : paymentMethod === 'online'
                  ? `Pay ${formatCurrency(totalAmount)}`
                  : 'Place order'}
            </PrimaryButton>

            <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-[#78716C]">
              <Lock className="h-3 w-3" /> Totals verified on the server at checkout
            </p>
          </div>
        </div>
      </form>
    </PageTransition>
  );
};
