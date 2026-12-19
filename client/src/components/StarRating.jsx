import { useState } from 'react';
import { CheckCircle2, Star } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { PrimaryButton } from './MotionPrimitives';

const STAR_LABELS = {
  1: 'Needs work',
  2: 'Okay',
  3: 'Good',
  4: 'Very good',
  5: 'Great',
};

export const RatingBadge = ({ averageRating, ratingCount }) => {
  if (!ratingCount || !averageRating) return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-amber-800 tabular-nums">
      <Star className="h-3 w-3 fill-amber-400 text-amber-500" />
      {Number(averageRating).toFixed(1)}
      <span className="font-normal text-amber-700/80">({ratingCount})</span>
    </span>
  );
};

export const OrderRatingCard = ({ order, onRated }) => {
  const { showToast } = useToast();
  const [stars, setStars] = useState(5);
  const [hovered, setHovered] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!order || order.orderStatus !== 'Completed') return null;

  if (order.rating?.stars) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-700" />
            <h3 className="font-display text-base font-bold text-[#1C1917]">Your rating</h3>
          </div>
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <Star
                key={n}
                className={`h-4.5 w-4.5 ${
                  n <= order.rating.stars
                    ? 'fill-amber-400 text-amber-500'
                    : 'text-stone-300'
                }`}
              />
            ))}
            <span className="ml-1.5 font-mono text-xs font-bold text-[#1C1917]">
              {order.rating.stars}/5
            </span>
          </div>
        </div>
        {order.rating.comment && (
          <p className="mt-2.5 rounded-lg border border-[#E6DFD3] bg-[#FFFDF9] px-3.5 py-2.5 text-xs text-[#44403C]">
            &ldquo;{order.rating.comment}&rdquo;
          </p>
        )}
      </div>
    );
  }

  const activeStars = hovered || stars;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.post(`/orders/${order._id}/rate`, { stars, comment });
      showToast({
        title: 'Rating saved',
        message: 'Thanks for the feedback.',
        type: 'success',
      });
      if (onRated) onRated(res.data.data.order);
    } catch (err) {
      showToast({ title: 'Could not save rating', message: err.message, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-[#E6DFD3] bg-[#FFFDF9] p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-base font-bold text-[#1C1917]">How was your order?</h3>
          <p className="mt-0.5 font-mono text-xs text-[#78716C]">
            {order.orderNumber} · Token {order.pickupToken}
          </p>
        </div>
        <span className="rounded-md bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
          {STAR_LABELS[activeStars]}
        </span>
      </div>

      <div className="mt-4 flex items-center gap-1.5">
        {[1, 2, 3, 4, 5].map((n) => {
          const filled = n <= activeStars;
          return (
            <button
              key={n}
              type="button"
              onMouseEnter={() => setHovered(n)}
              onMouseLeave={() => setHovered(0)}
              onClick={() => setStars(n)}
              aria-label={`Rate ${n} star${n > 1 ? 's' : ''}`}
              className="rounded-lg p-1.5 transition-colors hover:bg-amber-50 focus:outline-none"
            >
              <Star
                className={`h-7 w-7 transition-colors ${
                  filled ? 'fill-amber-400 text-amber-500' : 'text-stone-300'
                }`}
              />
            </button>
          );
        })}
      </div>

      <div className="mt-4">
        <textarea
          rows={2}
          maxLength={400}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Optional note on taste, portion, or wait time..."
          className="w-full rounded-lg border border-[#DDD4C6] bg-white p-3 text-sm outline-none focus:border-[#C84B18] focus:ring-2 focus:ring-[#C84B18]/15"
        />
      </div>

      <div className="mt-4 flex justify-end">
        <PrimaryButton type="submit" disabled={submitting}>
          {submitting ? 'Saving...' : `Submit ${stars}/5 Rating`}
        </PrimaryButton>
      </div>
    </form>
  );
};
